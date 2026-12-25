// Sends enquiry emails through Brevo's web API (works where SMTP is blocked).
const WHATSAPP = "+91 86928 91857";

const workLabels = {
    web: "Website and App",
    onset: "On-set Shoot",
    virtual: "Virtual Shoot",
    dna: "Brand DNA Reading and Strategy",
    writing: "Content Writing",
    social: "Social Media",
    unsure: "Not sure yet",
};

const durationLabels = { month: "Within a month", "1-3": "In one to three months", later: "Later", flex: "Flexible" };

const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const send = async (message) => {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ sender: { name: "Aarti Yadav", email: process.env.MAIL_FROM }, ...message }),
        signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Brevo ${response.status}: ${await response.text()}`);

};

const layout = (content) => `
<div style="background:#170C17;padding:32px;font-family:Georgia,serif;color:#F3ECE4">
  <div style="max-width:560px;margin:auto;border:1px solid #D9BF94;padding:32px;line-height:1.6">${content}</div>
</div>`;

// To you: the full enquiry.
const ownerEmail = (c) => {
    const rows = [
        ["Name", c.name],
        ["Brand", c.brand],
        ["Email", c.email],
        ["WhatsApp", c.number || "Not given"],
        ["Services", (c.work ?? []).map((w) => workLabels[w] ?? w).join(", ")],
        ["Start", durationLabels[c.duration] ?? c.duration],
        ["About the brand", c.brandNote],
    ];
    return {
        to: [{ email: process.env.OWNER_EMAIL }],
        replyTo: { email: c.email }, // "Reply" goes straight to the enquirer
        subject: `New enquiry from ${c.name} (${c.brand})`,
        htmlContent: layout(
            `<h2 style="color:#D9BF94;margin-top:0">New enquiry</h2>` +
                rows.map(([label, value]) => `<p><strong style="color:#D9BF94">${label}</strong><br>${escapeHtml(value).replace(/\n/g, "<br>")}</p>`).join("")
        ),
    };
};

// To the enquirer: a short confirmation.
const clientEmail = (c) => ({
    to: [{ email: c.email }],
    replyTo: { email: process.env.OWNER_EMAIL },
    subject: "Thank you, I have your enquiry",
    htmlContent: layout(
        `<h2 style="color:#D9BF94;margin-top:0">Thank you, ${escapeHtml(String(c.name).slice(0, 60))}.</h2>
         <p>I have your enquiry and will reply within 24 hours.</p>
         <p>If it is urgent, message me on WhatsApp at ${WHATSAPP}.</p>
         <p style="margin-bottom:0">Aarti Yadav<br>Creative Director</p>`
    ),
});

// Never throws: the enquiry is already saved, so a mail problem is only logged.
// Never throws: the enquiry is already saved, so a mail problem is only logged.
export const sendEnquiryEmails = async (contact) => {
    // Shows only whether each setting exists, never its value
    console.log("Sending enquiry emails", {
        key: Boolean(process.env.BREVO_API_KEY),
        from: Boolean(process.env.MAIL_FROM),
        owner: Boolean(process.env.OWNER_EMAIL),
    });

    const results = await Promise.allSettled([send(ownerEmail(contact)), send(clientEmail(contact))]);

    results.forEach((r, i) => {
        const who = i === 0 ? "owner" : "client";
        if (r.status === "fulfilled") console.log(`Email accepted by Brevo: ${who}`);
        else console.error(`Enquiry email error (${who}):`, r.reason.message);
    });
};