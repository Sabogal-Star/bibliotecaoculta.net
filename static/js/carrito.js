
// script.js - Carrito simple y validaciones para La Biblioteca Oculta
(function(){
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  const addBtns = document.querySelectorAll('.add-to-cart');
  const cartList = $('#cartList');
  const cartEmpty = $('#cartEmpty');
  const cartTotalEl = $('#cartTotal');
  const cartCount = $('#cartCount');
  const clearCartBtn = $('#clearCart');

  const invoiceForm = $('#invoiceForm');
  const invoiceItems = $('#invoiceItems');
  const invoiceSubtotal = $('#invoiceSubtotal');
  const invoiceTax = $('#invoiceTax');
  const invoiceTotal = $('#invoiceTotal');
  const downloadInvoiceBtn = $('#downloadInvoice');

  let cart = JSON.parse(localStorage.getItem('biblioteca_cart')) || [];

  function saveCart(){ localStorage.setItem('biblioteca_cart', JSON.stringify(cart)); renderCart(); }

  function formatNumber(v){ return Number(v).toLocaleString('es-CO', {minimumFractionDigits:2, maximumFractionDigits:2}); }

  function calcTotal(){ return cart.reduce((s,i)=> s + (i.qty * i.price), 0); }

  function renderCart(){
    cartList.innerHTML = '';
    if(cart.length === 0){
      cartEmpty.style.display = 'block';
    } else {
      cartEmpty.style.display = 'none';
      cart.forEach((it, idx) => {
        const li = document.createElement('li');
        li.className = 'list-group-item d-flex justify-content-between align-items-center';
        li.innerHTML = `
          <div>
            <div><strong>${escapeHtml(it.name)}</strong></div>
            <div class="small text-muted">Cant: ${it.qty} — Precio: ${formatNumber(it.price)}</div>
          </div>
          <div class="d-flex align-items-center gap-2">
            <div><strong>${formatNumber(it.qty * it.price)}</strong></div>
            <button class="btn btn-sm btn-outline-danger remove-btn" data-idx="${idx}">Eliminar</button>
          </div>
        `;
        cartList.appendChild(li);
      });
    }
    cartTotalEl.textContent = formatNumber(calcTotal());
    if(document.getElementById('cartCount')) cartCount.textContent = cart.length;
    updateInvoicePreview();
  }

  function escapeHtml(s){ return String(s).replace(/[&<>"']/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }); }

  // Add to cart
  addBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-name');
      const price = parseFloat(btn.getAttribute('data-price'));
      const existing = cart.find(i => i.name === name && i.price === price);
      if(existing) existing.qty += 1;
      else cart.push({name, price, qty:1});
      saveCart();
    });
  });

  // Remove (event delegation)
  cartList.addEventListener('click', (e) => {
    if(e.target.matches('.remove-btn')){
      const idx = parseInt(e.target.getAttribute('data-idx'), 10);
      if(!isNaN(idx)){
        cart.splice(idx,1);
        saveCart();
      }
    }
  });

  clearCartBtn.addEventListener('click', () => {
    if(confirm('¿Vaciar el carro?')){ cart = []; saveCart(); }
  });

  function updateInvoicePreview(){
    invoiceItems.value = cart.map(it=> `${it.qty} x ${it.name} — ${formatNumber(it.price)} = ${formatNumber(it.qty*it.price)} COP`).join('\\n');
    const subtotal = calcTotal();
    const tax = subtotal * 0.19;
    invoiceSubtotal.textContent = formatNumber(subtotal);
    invoiceTax.textContent = formatNumber(tax);
    invoiceTotal.textContent = formatNumber(subtotal + tax);
    downloadInvoiceBtn.disabled = cart.length === 0;
  }

  // Invoice form submit
  invoiceForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if(cart.length === 0){ alert('El carro está vacío. Agrega productos antes de generar la factura.'); return; }
    if(!invoiceForm.checkValidity()){ invoiceForm.classList.add('was-validated'); return; }
    const data = {
      invoiceNumber: $('#invoiceNumber').value.trim(),
      customerName: $('#customerName').value.trim(),
      customerEmail: $('#customerEmail').value.trim(),
      customerAddress: $('#customerAddress').value.trim(),
      items: cart.slice(),
      subtotal: calcTotal(),
      tax: calcTotal() * 0.19,
      total: calcTotal() * 1.19,
      createdAt: new Date().toLocaleString()
    };
    const txt = generateInvoiceText(data);
    const blob = new Blob([txt], {type:'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `factura_${data.invoiceNumber || 'sin_num'}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    if(confirm('¿Deseas vaciar el carro después de generar la factura?')){ cart = []; saveCart(); }
  });

  downloadInvoiceBtn.addEventListener('click', () => {
    if(cart.length === 0) return;
    const data = {
      invoiceNumber: $('#invoiceNumber').value.trim(),
      customerName: $('#customerName').value.trim(),
      customerEmail: $('#customerEmail').value.trim(),
      customerAddress: $('#customerAddress').value.trim(),
      items: cart.slice(),
      subtotal: calcTotal(),
      tax: calcTotal() * 0.19,
      total: calcTotal() * 1.19,
      createdAt: new Date().toLocaleString()
    };
    const txt = generateInvoiceText(data);
    const blob = new Blob([txt], {type:'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `factura_${data.invoiceNumber || 'sin_num'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  });

  function generateInvoiceText(d){
    let out = [];
    out.push('FACTURA / VENTA');
    out.push('Número: ' + (d.invoiceNumber || 'N/A'));
    out.push('Fecha: ' + d.createdAt);
    out.push('Cliente: ' + d.customerName);
    out.push('Email: ' + d.customerEmail);
    out.push('Dirección: ' + d.customerAddress);
    out.push('\\nItems:');
    d.items.forEach(it => out.push(` - ${it.qty} x ${it.name} @ ${formatNumber(it.price)} = ${formatNumber(it.qty*it.price)} COP`));
    out.push('\\nSubtotal: ' + formatNumber(d.subtotal) + ' COP');
    out.push('IVA (19%): ' + formatNumber(d.tax) + ' COP');
    out.push('Total: ' + formatNumber(d.total) + ' COP');
    return out.join('\\n');
  }

  // Init
  renderCart();

})();
