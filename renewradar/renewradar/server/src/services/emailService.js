import nodemailer from 'nodemailer';

export function createSmtpTransport({ host, port, secure, user, password }) {
  return nodemailer.createTransport({
    host,
    port,
    secure,
    ...(user && password ? { auth: { user, pass: password } } : {}),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return entities[character];
  });
}

export function createRenewalReminderSender({ transport, from, frontendOrigin }) {
  return ({ to, recipientName, subscription, renewalDate }) => {
    const name = subscription.name.replace(/[\r\n]+/g, ' ').trim();
    const greeting = recipientName || 'there';
    const text = [
      `Hi ${greeting},`,
      '',
      `Your ${name} subscription renews on ${renewalDate}, in two days.`,
      'Review your subscriptions:',
      frontendOrigin,
      '',
      'RenewRadar',
    ].join('\n');

    return transport.sendMail({
      from,
      to,
      subject: `Renewal reminder: ${name} renews in 2 days`,
      text,
      html: `<p>Hi ${escapeHtml(greeting)},</p><p>Your <strong>${escapeHtml(name)}</strong> subscription renews on <strong>${renewalDate}</strong>, in two days.</p><p><a href="${escapeHtml(frontendOrigin)}">Review your subscriptions</a></p><p>RenewRadar</p>`,
    });
  };
}
