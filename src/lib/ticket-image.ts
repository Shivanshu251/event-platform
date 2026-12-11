import QRCode from "qrcode";

/** Draws a ticket PNG with a QR code holding the registration ID and triggers a download. */
export async function downloadTicket(opts: { code: string; eventName: string; ticket: string; date: string; place: string }) {
  const W = 900, H = 420;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); if (!g) return;
  g.fillStyle = "#FFFDF9"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#FDE2E4"; g.beginPath(); g.roundRect(20, 20, W - 40, H - 40, 28); g.fill();
  g.fillStyle = "#FFF4CC"; g.beginPath(); g.arc(W - 60, 60, 40, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#DCEBFF"; g.beginPath(); g.arc(80, H - 50, 30, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#D6457A"; g.font = "bold 28px Poppins, sans-serif"; g.fillText("✦ UTSAV", 60, 80);
  g.fillStyle = "#3B2F4A"; g.font = "bold 38px Poppins, sans-serif"; g.fillText(opts.eventName.slice(0, 28), 60, 150);
  g.font = "22px Nunito, sans-serif";
  g.fillText(`Ticket: ${opts.ticket}`, 60, 200); g.fillText(opts.date, 60, 235); g.fillText(opts.place.slice(0, 40), 60, 270);
  g.font = "bold 40px Poppins, sans-serif"; g.fillStyle = "#D6457A"; g.fillText(opts.code, 60, 340);
  const qr = await QRCode.toDataURL(opts.code, { margin: 1, width: 240, color: { dark: "#3B2F4A", light: "#FFFFFF" } });
  const img = new Image(); img.src = qr; await img.decode();
  g.fillStyle = "#FFFFFF"; g.beginPath(); g.roundRect(W - 310, 110, 260, 260, 20); g.fill();
  g.drawImage(img, W - 300, 120, 240, 240);
  const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = `${opts.code}.png`;
  document.body.appendChild(a); a.click(); a.remove();
}
