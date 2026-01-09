# Test Emails for PhishGuard AI

## 1. High-Risk Phishing Email (Account Suspension)

```
From: security@paypa1-verify.com
Subject: URGENT: Your PayPal Account Has Been Suspended

Dear Valued Customer,

We have detected unusual activity on your PayPal account and have temporarily suspended it for your protection. You must verify your identity within 24 hours or your account will be permanently closed.

Click here immediately to verify your account: http://paypal-security-verify.tk/login

If you do not respond within 24 hours, your account will be permanently deleted and all funds will be frozen.

Sincerely,
PayPal Security Team

This is an automated message. Please do not reply.
```

## 2. Critical-Risk Phishing Email (CEO Fraud)

```
From: ceo@company-urgent.net
Subject: RE: URGENT Wire Transfer Needed

I'm currently in a meeting with investors and need you to process an urgent wire transfer immediately. This is time-sensitive and confidential.

Transfer $45,000 to:
Account: 1234567890
Bank: International Trust Bank
Routing: 987654321

Do NOT discuss this with anyone else in the company. I'll explain when I'm back.

Please confirm once completed.

Best regards,
John Smith
CEO
```

## 3. Medium-Risk Phishing Email (Package Delivery)

```
From: delivery@fedex-tracking.info
Subject: Your package delivery failed - Action Required

Dear Customer,

We attempted to deliver your package (Tracking #: FX9876543210) but nobody was available to receive it.

To reschedule delivery, please update your delivery preferences:
https://fedex-redelivery-portal.com/update

Your package contains:
- 1 item from Amazon
- Weight: 2.5 lbs

Note: If not rescheduled within 48 hours, package will be returned to sender and a $25 storage fee will apply.

FedEx Delivery Services
```

## 4. Low-Risk Legitimate Email (for comparison)

```
From: notifications@github.com
Subject: [GitHub] Security alert: New sign-in from Windows device

Hi there,

A new sign-in to your GitHub account was detected.

Device: Windows 10
Location: San Francisco, CA
Time: January 9, 2024 at 2:45 PM PST
IP Address: 192.168.1.100

If this was you, you can safely ignore this email.

If this wasn't you, please secure your account immediately:
https://github.com/settings/security

Best,
The GitHub Team
```

## How to Test:

1. Navigate to the "FORENSICS" page in PhishGuard AI
2. Copy one of the above email samples
3. Paste it into the "Manual Forensic Input" text area
4. Click "Execute Neural Deconstruction"
5. Watch for the threat notification and review the detailed report

## Expected Results:

- **Email #1**: HIGH or CRITICAL risk (spoofed domain, urgency tactics, suspicious URL)
- **Email #2**: CRITICAL risk (CEO fraud, wire transfer, pressure tactics)
- **Email #3**: MEDIUM risk (suspicious domain, deadline pressure)
- **Email #4**: LOW risk (legitimate service, proper domain, no manipulation)
