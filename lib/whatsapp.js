// WhatsApp Cloud API. Off until Meta is set up: WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE
// (the approved "new review" template, Hebrew), WHATSAPP_APP_SECRET and WHATSAPP_VERIFY_TOKEN for the webhook.
const API = 'https://graph.facebook.com/v21.0'

export const whatsappReady = () =>
  !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TEMPLATE)

// An Israeli or international number as WhatsApp wants it (972501234567); null when it isn't one.
export function toWhatsAppNumber(phone) {
  let d = String(phone ?? '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  else if (d.startsWith('0')) d = `972${d.slice(1)}`
  return /^\d{10,15}$/.test(d) ? d : null
}

// Template values may not hold line breaks, tabs or long runs of spaces.
const text = (s, max) => ({ type: 'text', text: (String(s ?? '').replace(/\s+/g, ' ').trim() || '—').slice(0, max) })

async function send(body) {
  const res = await fetch(`${API}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...body }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.error) throw new Error(`WhatsApp: ${data.error?.message ?? res.status}`)
  return data
}

// The approved template: {{1}} branch, {{2}} stars, {{3}} reviewer, {{4}} review, {{5}} AI draft; button 1 = "פרסם".
export function sendReviewAlert(to, { branch, rating, author, comment, draft, reviewId }) {
  return send({
    to, type: 'template',
    template: {
      name: process.env.WHATSAPP_TEMPLATE, language: { code: 'he' },
      components: [
        { type: 'body', parameters: [text(branch, 100), text(rating, 2), text(author, 100), text(comment, 400), text(draft, 400)] },
        { type: 'button', sub_type: 'quick_reply', index: '0', parameters: [{ type: 'payload', payload: `publish:${reviewId}` }] },
      ],
    },
  })
}

// A plain reply; allowed only within 24 hours of the person's last message, which a button tap is.
export const sendText = (to, body) => send({ to, type: 'text', text: { body } })

// The store owner and, for a branch, its managers, who turned WhatsApp alerts on and have a usable number.
export async function alertPeople(db, ownerId, branchId) {
  let q = db.from('profiles').select('id, phone').eq('whatsapp_alerts', true)
  q = branchId ? q.or(`id.eq.${ownerId},and(role.eq.branch_manager,location_id.eq.${branchId})`) : q.eq('id', ownerId)
  const { data } = await q
  return (data ?? []).map(p => ({ id: p.id, number: toWhatsAppNumber(p.phone) })).filter(p => p.number)
}
