# Deploying TravelFinder US to Oracle Cloud (Ubuntu VM)

This guide covers deploying **TravelFinder US** (Next.js full-stack app with local JSON persistence in `data/store.json`) on an Oracle Cloud Infrastructure (OCI) Ubuntu VM over SSH, with copy-pasteable Linux commands for every step.

---

## 1. Open Ports 80 & 443 in Oracle Cloud (OCI)

*(OCI VCN Security Lists are configured in the OCI Web Console—or via the `oci` CLI from Linux if installed.)*

**Web Console:**
1. Open **Compute → Instances → Your Instance → Subnet → Security List**.
2. Add **Ingress Rules** for Source CIDR `0.0.0.0/0`, IP Protocol `TCP`, Destination Ports `80` and `443`.

**Optional OCI CLI (from Linux/Mac):**

```bash
# Replace <SECURITY_LIST_OCID> with your VCN Security List OCID
oci network security-list update \
  --security-list-id <SECURITY_LIST_OCID> \
  --ingress-security-rules '[
    {"source":"0.0.0.0/0","protocol":"6","tcpOptions":{"destinationPortRange":{"min":80,"max":80}}},
    {"source":"0.0.0.0/0","protocol":"6","tcpOptions":{"destinationPortRange":{"min":443,"max":443}}}
  ]'
```

---

## 2. Connect via SSH & Open Ubuntu Firewall

Run on your local machine to connect:

```bash
chmod 400 /path/to/your-key.key
ssh -i /path/to/your-key.key ubuntu@<YOUR_VM_PUBLIC_IP>
```

Run on the **Ubuntu VM** to update packages and open ports `80` and `443` in `iptables`:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx git curl iptables-persistent

sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

*(If you also use `ufw`, check `sudo ufw status` and run `sudo ufw allow 'Nginx Full'` if active.)*

---

## 3. Install Node.js 22 LTS & PM2

Run on the **Ubuntu VM**:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2

# Verify versions
node -v
npm -v
pm2 -v
```

---

## 4. Upload & Build TravelFinder

### Option A: Upload from your local machine (`rsync`)

Run on your **local machine** (new terminal tab):

```bash
rsync -avz --exclude node_modules --exclude .next --exclude data \
  -e "ssh -i /path/to/your-key.key" \
  /Users/yevhenbudysh/MyProjects/TravelFinder/ \
  ubuntu@<YOUR_VM_PUBLIC_IP>:/home/ubuntu/travelfinder/
```

### Option B: Clone from Git on the Ubuntu VM

```bash
git clone <YOUR_REPO_URL> /home/ubuntu/travelfinder
```

### Install dependencies & build (on the **Ubuntu VM**)

```bash
cd /home/ubuntu/travelfinder
npm install
npm run build
```

---

## 5. Start the App with PM2 (Auto-Restart on Reboot)

Run on the **Ubuntu VM**:

```bash
cd /home/ubuntu/travelfinder
pm2 start npm --name travelfinder -- start
pm2 save
pm2 startup
```

Copy and run the `sudo env PATH=...` command printed by `pm2 startup`, then verify the app is responding locally:

```bash
pm2 status
curl -I http://127.0.0.1:3000
```

---

## 6. Configure Nginx Reverse Proxy (Port 80 → 3000)

Run on the **Ubuntu VM**:

```bash
sudo tee /etc/nginx/sites-available/travelfinder > /dev/null <<'EOF'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/travelfinder /etc/nginx/sites-enabled/travelfinder
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl restart nginx
```

Test from the VM and then open `http://<YOUR_VM_PUBLIC_IP>` in your browser:

```bash
curl -I http://127.0.0.1
```

---

## 7. Optional: Enable HTTPS with Let's Encrypt (Requires Domain)

Run on the **Ubuntu VM** (after pointing your domain's DNS `A` record to `<YOUR_VM_PUBLIC_IP>`):

```bash
sudo sed -i 's/server_name _;/server_name yourdomain.com;/' /etc/nginx/sites-available/travelfinder
sudo nginx -t && sudo systemctl reload nginx

sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

---

## 8. Optional: Schedule Deal Scans via Linux `cron`

Run on the **Ubuntu VM** to add a 30-minute background scan job:

```bash
(crontab -l 2>/dev/null; echo "*/30 * * * * curl -fsS http://127.0.0.1:3000/api/cron/refresh >/dev/null 2>&1") | crontab -
crontab -l
```

---

## 9. Useful Maintenance & Update Commands

```bash
# View live app logs
pm2 logs travelfinder

# Restart after code updates (preserves data/store.json)
cd /home/ubuntu/travelfinder
npm install && npm run build && pm2 restart travelfinder
```
