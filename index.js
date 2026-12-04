// Checks pantomimafull.com and emails when the Alicante (19.02) tickets go on sale.
// Flags: --dry-run (check only, never email), --test-email (send a test email and exit).
const PAGE_URL = 'https://www.pantomimafull.com/'
const DATE = '(19.02)'
const VENUE = 'TEATRO PRINCIPAL DE ALICANTE'

const DRY_RUN = process.argv.includes('--dry-run')
const TEST_EMAIL = process.argv.includes('--test-email')

const sendEmail = async (subject, text) => {
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            personalizations: [{ to: [{ email: 'alexmayolc@gmail.com' }] }],
            from: { email: 'alexmayol@hotmail.com' },
            subject,
            content: [{ type: 'text/plain', value: text }]
        })
    })
    if (!res.ok) throw new Error(`SendGrid ${res.status}: ${await res.text()}`)
    console.log(`Email sent: ${subject}`)
}

const checkAlicante = async () => {
    const res = await fetch(PAGE_URL, { headers: { 'User-Agent': 'Mozilla/5.0' } })
    if (!res.ok) throw new Error(`${PAGE_URL} returned ${res.status}`)
    const html = await res.text()
    // ponytail: split on the event card class; breaks if the WP theme markup changes (then we alert, see below)
    const card = html.split('class="evento').find(c => c.includes(DATE) && c.includes(VENUE))
    if (!card) return `No encuentro ${DATE} ${VENUE} en la web. Revísalo a mano: ${PAGE_URL}`
    const buyLink = card.match(/href="([^"]+)"[^>]*>\s*Comprar/i)?.[1]
    if (buyLink) return `¡Entradas a la venta! Comprar: ${buyLink}`
    if (!/Proximamente/i.test(card)) return `Alicante ya no pone "Proximamente". Revisa: ${PAGE_URL}`
    return null
}

if (TEST_EMAIL) {
    await sendEmail('[TEST] Entradas Pantomima Full Alicante', 'Email de prueba del tracker de entradas.')
} else {
    const alert = await checkAlicante()
    console.log(alert ?? `Alicante ${DATE}: todavía Proximamente`)
    if (alert && !DRY_RUN) await sendEmail('Entradas Pantomima Full Alicante', alert)
}
