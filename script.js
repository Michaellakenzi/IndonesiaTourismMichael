// Indonesian Tourism — booking demo and micro-interactions
const $ = (selector) => document.querySelector(selector);
const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");

menuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

// Reveal elements when they enter the viewport.
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

// Set sensible default dates and prevent past check-in dates.
const today = new Date();
const dateString = date => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const tomorrow = new Date(today);
tomorrow.setDate(today.getDate() + 1);
const dayAfter = new Date(today);
dayAfter.setDate(today.getDate() + 3);
$("#checkIn").min = dateString(today);
$("#checkIn").value = dateString(tomorrow);
$("#checkOut").min = dateString(dayAfter);
$("#checkOut").value = dateString(dayAfter);

function rupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
  }).format(Math.max(0, Math.round(amount)));
}

function getNightCount() {
  const start = new Date($("#checkIn").value + "T00:00:00");
  const end = new Date($("#checkOut").value + "T00:00:00");
  return Math.round((end - start) / 86400000);
}

function calculateBooking() {
  const destinationOption = $("#destination").selectedOptions[0];
  const hotelOption = $("#hotelSelect").selectedOptions[0];
  const guests = Number($("#guests").value);
  const nights = getNightCount();
  const destinationCost = Number(destinationOption.dataset.price) * guests;
  const hotelCost = Number(hotelOption.dataset.price) * nights;
  const subtotal = destinationCost + hotelCost;
  const promoCode = $("#promo").value.trim().toUpperCase();
  const discount = promoCode === "JELAJAHI" ? subtotal * 0.05 : 0;
  const tax = (subtotal - discount) * 0.10;
  const total = subtotal - discount + tax;

  $("#nightCount").textContent = `${Math.max(0, nights)} malam`;
  $("#subtotal").textContent = rupiah(subtotal);
  $("#tax").textContent = rupiah(tax);
  $("#discount").textContent = `− ${rupiah(discount)}`;
  $("#total").textContent = rupiah(total);
  return { guests, nights, destinationCost, hotelCost, subtotal, discount, tax, total };
}

function validateBooking() {
  const name = $("#customerName").value.trim();
  const email = $("#customerEmail").value.trim();
  const phone = $("#customerPhone").value.trim();
  const checkIn = $("#checkIn").value;
  const checkOut = $("#checkOut").value;
  const error = $("#formError");
  error.textContent = "";

  if (name.length < 3) error.textContent = "Masukkan nama lengkap (minimal 3 karakter).";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) error.textContent = "Masukkan alamat email yang valid.";
  else if (!/^[0-9+ -]{9,16}$/.test(phone)) error.textContent = "Masukkan nomor WhatsApp yang valid (9–16 karakter).";
  else if (!checkIn || !checkOut || getNightCount() < 1) error.textContent = "Tanggal check-out harus setelah tanggal check-in.";
  else if (new Date(checkIn + "T00:00:00") < new Date(dateString(today) + "T00:00:00")) error.textContent = "Tanggal check-in tidak boleh di masa lalu.";
  else if ($("#promo").value.trim() && $("#promo").value.trim().toUpperCase() !== "JELAJAHI") error.textContent = "Kode promo tidak dikenali. Gunakan JELAJAHI atau kosongkan.";
  return !error.textContent;
}

function createBookingSummary(calculation) {
  const destination = $("#destination").selectedOptions[0].textContent.split(" — ")[0];
  const hotel = $("#hotelSelect").selectedOptions[0].textContent.split(" — ")[0];
  const name = $("#customerName").value.trim();
  const email = $("#customerEmail").value.trim();
  const phone = $("#customerPhone").value.trim();
  const code = "IDT-" + Date.now().toString().slice(-8);
  const rows = [
    ["Nama pemesan", name], ["Email", email], ["WhatsApp", phone],
    ["Destinasi", destination], ["Hotel", hotel],
    ["Check-in", $("#checkIn").value], ["Check-out", $("#checkOut").value],
    ["Durasi", `${calculation.nights} malam`], ["Jumlah tamu", `${calculation.guests} orang`],
    ["Subtotal", rupiah(calculation.subtotal)], ["Pajak 10%", rupiah(calculation.tax)],
    ["Diskon", rupiah(calculation.discount)]
  ];
  $("#receiptCode").textContent = `KODE REFERENSI: ${code}`;
  $("#receiptDetails").innerHTML = rows.map(([label, value]) =>
    `<div class="receipt-detail"><span>${label}</span><strong>${escapeHTML(value)}</strong></div>`
  ).join("");
  $("#receiptTotal").textContent = rupiah(calculation.total);
  $("#confirmationWrap").hidden = false;
  $("#confirmationWrap").scrollIntoView({ behavior: "smooth", block: "start" });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

["#destination", "#hotelSelect", "#guests", "#checkIn", "#checkOut", "#promo"].forEach(selector => {
  $(selector).addEventListener("input", () => {
    if (selector === "#checkIn") {
      const nextDay = new Date($("#checkIn").value + "T00:00:00");
      nextDay.setDate(nextDay.getDate() + 1);
      $("#checkOut").min = dateString(nextDay);
      if (getNightCount() < 1) $("#checkOut").value = dateString(nextDay);
    }
    calculateBooking();
  });
});

$("#bookingForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!validateBooking()) return;
  const result = calculateBooking();
  createBookingSummary(result);
});

document.querySelectorAll(".small-book").forEach(button => {
  button.addEventListener("click", () => {
    $("#hotelSelect").value = button.dataset.hotel;
    calculateBooking();
    $("#booking").scrollIntoView({ behavior: "smooth" });
  });
});

$("#printReceipt").addEventListener("click", () => window.print());
$("#newBooking").addEventListener("click", () => {
  $("#bookingForm").reset();
  $("#checkIn").value = dateString(tomorrow);
  $("#checkOut").value = dateString(dayAfter);
  $("#confirmationWrap").hidden = true;
  calculateBooking();
  $("#booking").scrollIntoView({ behavior: "smooth" });
});

calculateBooking();
