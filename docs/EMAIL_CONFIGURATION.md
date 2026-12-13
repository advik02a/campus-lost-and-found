# HTTPS-Based Email Configuration

This document explains how to configure and use HTTPS-based email sending in the Campus Lost & Found application.

## Overview

The application supports multiple email delivery methods, all using secure HTTPS connections:

1. **Resend API (Recommended)** - HTTPS REST API
2. **SendGrid API (Alternative)** - HTTPS REST API  
3. **Gmail SMTP (Fallback)** - Secure SMTP with TLS

## Why HTTPS-Based Email?

Traditional SMTP requires:
- Opening outbound ports (25, 465, 587)
- May be blocked by hosting providers (Render, Railway, Vercel Edge Functions)

HTTPS-based APIs work everywhere because:
- Only requires outbound HTTPS (port 443) - always allowed
- No port configuration needed
- Works on free/cheap hosting tiers
- More reliable delivery tracking

## Configuration

### Option 1: Resend (Recommended)

Resend is the primary recommendation because:
- Free tier available (50 emails/day on free plan)
- Simple API, excellent deliverability
- Works on any hosting platform
- Built-in analytics

**Setup:**
1. Sign up at https://resend.com
2. Go to https://resend.com/api-keys
3. Create a new API key
4. Set environment variable:

```bash
RESEND_API_KEY=re_XXXXXXXXXXXXXXXXXXXXXXXX
```

5. (Optional) Set your verified domain/email:
```bash
EMAIL_FROM=your@domain.com
```

### Option 2: SendGrid

SendGrid is an alternative option with:
- Generous free tier (100 emails/day)
- Good deliverability rates
- Extensive API

**Setup:**
1. Sign up at https://sendgrid.com
2. Go to Settings > API Keys
3. Create a new API key
4. Set environment variable:

```bash
SENDGRID_API_KEY=SG.XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

### Option 3: Gmail SMTP (Local Development Fallback)

Uses secure SMTP with STARTTLS:
- Connects to Gmail's servers via port 587
- Requires Gmail account credentials

**Setup:**
1. Create a Gmail account
2. Enable 2-Factor Authentication
3. Generate an "App Password" at https://myaccount.google.com/apppasswords
4. Set environment variables:

```bash
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-16-digit-app-password
```

⚠️ **Warning:** Gmail restricts sending to ~100 emails/day for new accounts and may require manual approval for verification emails.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `RESEND_API_KEY` | No* | Resend API key (preferred for production) |
| `SENDGRID_API_KEY` | No* | SendGrid API key (alternative) |
| `EMAIL_USER` | No** | Gmail/SMTP user email (fallback) |
| `EMAIL_PASS` | No** | Gmail/SMTP app password (fallback) |
| `EMAIL_FROM` | No | Sender display name/email |

*Choose either `RESEND_API_KEY` OR `SENDGRID_API_KEY` for production
**Required only for Gmail fallback

## Email Templates

The system sends three types of emails:

1. **Account Verification** - Sent when users register
2. **Password Reset** - Sent when users request password recovery
3. **Resend Verification** - Sent when users request a new verification link

## Production Checklist

Before deploying:

1. ✅ Set `CLIENT_URL` to your production HTTPS domain
2. ✅ Configure `RESEND_API_KEY` or `SENDGRID_API_KEY`
3. ✅ Verify sending domain in your email provider
4. ✅ Test email delivery in staging
5. ✅ Update CORS settings if needed

## Testing

To test email configuration:

```bash
# Test Resend (requires API key)
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Check console output for email delivery logs
```

## Troubleshooting

### Emails not being sent

1. Check console logs for `[Email]` prefix
2. Verify environment variables are set
3. Test with: `node -e "import('./config/email.js').then(m => m.sendEmail({to:'test@example.com',subject:'Test',html:'<p>Test</p>'}))"`

### Resend API errors

- Check API key is valid
- Verify `EMAIL_FROM` is verified in Resend dashboard
- Check Resend rate limits

### Gmail SMTP issues

- Ensure app password is used (not regular password)
- Check 2FA is enabled
- Verify no typos in EMAIL_USER/EMAIL_PASS

## Migration from SMTP to HTTPS API

If you're currently using Gmail SMTP and want to migrate:

1. Set `RESEND_API_KEY` in your environment
2. Remove `EMAIL_USER` and `EMAIL_PASS` (optional - they'll still work as fallback)
3. Deploy - emails will automatically use Resend
4. Verify first 50 emails are delivered correctly

The code automatically detects and uses the HTTPS API without code changes!
