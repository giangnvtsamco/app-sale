/* Ô gợi ý mã sản phẩm (v1.17.1) · thay cho <datalist> của trình duyệt (danh sách tự đóng sau ~1 giây trên Chrome Windows,
 * chỉ tìm theo mã). Gõ mã hoặc tên để lọc, bấm chọn hoặc dùng phím ↑ ↓ Enter, Esc để đóng.
 * goiYMa(box, sel, nguon): box = vùng chứa các ô nhập (bảng vẽ lại thoải mái), sel = bộ chọn ô mã (VD 'input[data-k="ma"]'),
 * nguon() = [{ ma, ten, phu }] (phu: chữ nhỏ bên phải, VD "tồn 5"). Chọn xong: ghi mã vào ô rồi phát sự kiện "input" như khi gõ. */
(() => {
  const P = document.createElement('div');
  P.className = 'goiy'; P.hidden = true; P.setAttribute('role', 'listbox');
  const css = document.createElement('style');
  css.textContent = `.goiy{position:fixed;z-index:9999;background:var(--paper);border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 28px rgba(17,24,39,.18);
    max-height:300px;overflow:auto;padding:4px;min-width:280px;max-width:min(520px,calc(100vw - 16px))}
  .goiy button{display:flex;gap:10px;align-items:baseline;width:100%;text-align:left;border:0;background:none;color:inherit;padding:7px 10px;border-radius:8px;cursor:pointer;font:inherit;font-size:13px}
  .goiy button.on,.goiy button:hover{background:var(--accent-soft)}
  .goiy .m{font-family:var(--mono);font-size:12px;white-space:nowrap}.goiy .t{flex:1;min-width:0}.goiy .p{color:var(--muted);font-size:11.5px;white-space:nowrap}
  .goiy .e{padding:8px 10px;color:var(--muted);font-size:12.5px}`;
  document.head.appendChild(css);
  const gan = () => { if (!P.isConnected) document.body.appendChild(P); };
  let IN = null, DS = [], ON = 0, NG = null;
  const bo = s => (window.norm ? window.norm(s) : String(s || '').toLowerCase());
  function dat() {
    if (!IN || !IN.isConnected) return dong();
    const r = IN.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { P.hidden = true; return; }
    P.hidden = false;
    const w = Math.max(r.width, 300), left = Math.max(8, Math.min(r.left, innerWidth - w - 8));
    P.style.left = left + 'px'; P.style.width = w + 'px';
    const duoi = innerHeight - r.bottom, h = Math.min(300, P.scrollHeight + 2);
    if (duoi < h + 8 && r.top > duoi) { P.style.top = ''; P.style.bottom = (innerHeight - r.top + 4) + 'px'; }
    else { P.style.bottom = ''; P.style.top = (r.bottom + 4) + 'px'; }
  }
  function ve() {
    const q = bo(IN.value.trim()), all = NG() || [];
    DS = (q ? all.filter(x => bo(x.ma + ' ' + x.ten).includes(q)) : all).slice(0, 60);
    if (q && DS.length === 1 && DS[0].ma.toUpperCase() === IN.value.trim().toUpperCase()) { P.hidden = true; return; } // đã đúng mã
    ON = Math.min(ON, Math.max(0, DS.length - 1));
    gan();
    P.innerHTML = DS.length ? DS.map((x, i) => `<button type="button" data-i="${i}" class="${i === ON ? 'on' : ''}" role="option"><span class="m">${esc(x.ma)}</span><span class="t">${esc(x.ten)}</span>${x.phu ? `<span class="p">${esc(x.phu)}</span>` : ''}</button>`).join('')
      : '<div class="e">Không có mã phù hợp. Món ngoài danh mục: để trống mã, gõ tên.</div>';
    dat();
  }
  function dong() { P.hidden = true; IN = null; }
  function chon(i) {
    const x = DS[i], el = IN; if (!x || !el) return;
    dong();
    el.value = x.ma;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  P.addEventListener('mousedown', e => e.preventDefault()); // giữ con trỏ trong ô, không làm ô mất focus
  P.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) chon(+b.dataset.i); });
  window.addEventListener('scroll', () => { if (IN) dat(); }, true);
  window.addEventListener('resize', () => { if (IN) dat(); });
  window.goiYMa = function (box, sel, nguon) {
    box.addEventListener('focusin', e => { const t = e.target.closest(sel); if (!t) return; IN = t; NG = nguon; ON = 0; ve(); });
    box.addEventListener('input', e => { const t = e.target.closest(sel); if (!t || !e.isTrusted) return; IN = t; NG = nguon; ON = 0; ve(); });
    box.addEventListener('focusout', e => { if (e.target === IN) setTimeout(() => { if (IN && document.activeElement !== IN) dong(); }, 120); });
    box.addEventListener('keydown', e => {
      if (!IN || e.target !== IN || P.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ON = (ON + (e.key === 'ArrowDown' ? 1 : -1) + DS.length) % Math.max(1, DS.length); ve(); const b = P.querySelector('.on'); if (b) b.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { if (DS.length) { e.preventDefault(); chon(ON); } }
      else if (e.key === 'Escape') dong();
    });
  };
})();
