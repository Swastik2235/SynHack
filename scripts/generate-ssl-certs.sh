#!/bin/bash

# SSL Certificate Generation Script
# Usage: ./scripts/generate-ssl-certs.sh [domain]

set -e

DOMAIN=${1:-localhost}
SSL_DIR="nginx/ssl"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "🔐 Generating SSL certificates for $DOMAIN..."

cd "$PROJECT_ROOT"

# Create SSL directory
mkdir -p "$SSL_DIR"

# Generate self-signed certificate for development
if [ "$DOMAIN" = "localhost" ]; then
    echo "📝 Generating self-signed certificate for development..."
    
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout "$SSL_DIR/key.pem" \
        -out "$SSL_DIR/cert.pem" \
        -subj "/C=IN/ST=Maharashtra/L=Nagpur/O=VNIT/OU=IT/CN=$DOMAIN"
    
    echo "✅ Self-signed certificate generated"
    echo ""
    echo "Certificate: $SSL_DIR/cert.pem"
    echo "Private Key: $SSL_DIR/key.pem"
    echo ""
    echo "⚠️  Note: This is a self-signed certificate for development only."
    echo "For production, use Let's Encrypt or a trusted CA."
else
    echo "📝 For production domain: $DOMAIN"
    echo ""
    echo "Please use Let's Encrypt to generate certificates:"
    echo ""
    echo "1. Install certbot:"
    echo "   sudo apt-get install certbot"
    echo ""
    echo "2. Generate certificate:"
    echo "   sudo certbot certonly --standalone -d $DOMAIN"
    echo ""
    echo "3. Copy certificates to nginx/ssl/:"
    echo "   sudo cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem $SSL_DIR/cert.pem"
    echo "   sudo cp /etc/letsencrypt/live/$DOMAIN/privkey.pem $SSL_DIR/key.pem"
    echo ""
    echo "4. Setup auto-renewal:"
    echo "   sudo certbot renew --dry-run"
    echo ""
fi
