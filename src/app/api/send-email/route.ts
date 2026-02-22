import { Resend } from 'resend';

export async function POST(request: Request) {
  const { to, subject, text } = await request.json();
  const resend = new Resend(process.env.RESEND_API_KEY);

  try {
    const data = await resend.emails.send({
      from: 'your@email.com', // Use a verified sender
      to,
      subject,
      text,
    });
    return new Response(JSON.stringify({ success: true, data }), { status: 200 });
  } catch (error) {
    return new Response(JSON.stringify({ success: false, error }), { status: 500 });
  }
}