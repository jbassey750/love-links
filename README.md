# love-links

## OTP email configuration

Configure the backend email environment with the SMTP host and credentials
provided by the existing email provider. For Resend SMTP, use implicit TLS:

```env
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=resend
SMTP_PASS=<Resend SMTP API key>
SMTP_FROM=<verified sender address>
```

Set these variables in the deployed backend environment and restart or redeploy
the service after changing them. Do not commit credentials.

## Realtime delivery

The authenticated `/api/events/stream` endpoint delivers non-chat notifications
over SSE, including date-plan notifications. Chat messages, read receipts, and
presence updates use the authenticated Socket.IO connection. Socket.IO and SSE
must be allowed through the deployment proxy without buffering; the SSE heartbeat
is sent every 25 seconds.

Moderator text replies use the authenticated `moderator:reply` Socket.IO event,
which runs the same assignment ownership, expiry, and reply-claim checks as the
HTTP moderator reply route. Assignment lifecycle notifications remain on SSE.

Set `CLIENT_URL` to the deployed frontend origin so both transports accept the
frontend. FCM push delivery is limited to incoming messages and newly created
conversations (matches). The backend requires `FIREBASE_PROJECT_ID` and either
`GOOGLE_APPLICATION_CREDENTIALS` or application-default credentials.