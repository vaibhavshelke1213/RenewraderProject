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
  return ({ to, recipientName, subscription, renewalDate, reminderDateTime }) => {
    const name = subscription.name.replace(/[\r\n]+/g, ' ').trim();
    const greeting = recipientName || 'there';
    const text = [
      `Hi ${greeting},`,
      '',
      `Your ${name} subscription is scheduled to renew on ${renewalDate}.`,
      `This reminder was scheduled for ${reminderDateTime}.`,
      'Review your subscriptions:',
      frontendOrigin,
      '',
      'RenewRadar',
    ].join('\n');

    return transport.sendMail({
      from,
      to,
      subject: `Renewal reminder: ${name} renews on ${renewalDate}`,
      text,
      html: `<p>Hi ${escapeHtml(greeting)},</p><p>Your <strong>${escapeHtml(name)}</strong> subscription is scheduled to renew on <strong>${escapeHtml(renewalDate)}</strong>.</p><p>This reminder was scheduled for ${escapeHtml(reminderDateTime)}.</p><p><a href="${escapeHtml(frontendOrigin)}">Review your subscriptions</a></p><p>RenewRadar</p>`,
    });
  };
}
