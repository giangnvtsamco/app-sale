/* Tab Quà tặng · trang sale Phòng Kinh Doanh (v1.17)
 * Sale gửi yêu cầu quà tặng / phụ kiện cho khách của mình, kèm ảnh/PDF đề xuất bán hàng (giống kích hoạt bảo hiểm).
 * Giang xử lý ở trang Quản lý › Kho PK › Yêu cầu sale: đặt hàng, nhập, xuất tặng → trạng thái tự cập nhật ở đây.
 * Dùng chung: auth, call, $, $$, esc, norm, toast, busy, hl, shrinkImage, fileToBase64, pinLoi (index.html + samco-core). */
(() => {
  let QT = null, sel = null, edit = null, dx = null, mon = [];
  const fm = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('vi-VN');
  const CHIP = { 'Sale gửi': 'warn', 'Đã đặt hàng': 'acc', 'Đã nhập': 'acc', 'Đã giao': 'acc', 'Hoàn tất': 'ok', 'Trả về sale': 'bad', 'Hủy': 'mute' };
  const GHI = { 'Sale gửi': 'Giang đang xem', 'Đã đặt hàng': 'Giang đã đặt hàng', 'Đã nhập': 'Hàng đã về, chờ lắp / giao khách', 'Hoàn tất': 'Hoàn tất' };
  const money = n => (Number(n) || 0).toLocaleString('vi-VN');
  const iso = s => { const m = String(s || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
  const vn = v => v ? v.split('-').reverse().join('/') : '';

  async function load() {
    if (!QT) $('#qtList').innerHTML = '<div class="loading"><span class="spin"></span>Đang tải…</div>';
    try { QT = await call('khoYcInit', auth); render(); }
    catch (e) {
      if (/PIN/.test(String(e))) return pinLoi(e);
      if (QT) return toast(String(e) + ' Đang hiện dữ liệu lần trước.', 1);
      $('#qtList').innerHTML = `<div class="empty">${esc(e)}<br><button class="btn sm out" style="margin-top:10px" onclick="qtLoad()">Thử lại</button></div>`;
    }
  }
  window.qtLoad = load;
  window.qtReset = () => { QT = null; };
  window.qtCo = () => !!QT;

  function render() {
    const rs = QT.yc.filter(y => y.tt !== 'Hủy');
    $('#qtList').innerHTML = rs.length ? rs.map(y => `<button class="bh-card" data-id="${esc(y.id)}">
      <span class="top"><span class="t">${esc(y.kh)}</span><span class="chip ${CHIP[y.tt] || 'mute'}">${esc(y.tt)}</span></span>
      <span class="s">${esc(y.lx)} · gửi <span class="mono">${esc(y.ngay.slice(0, 5))}</span>${y.lap ? ' · lắp <span class="mono">' + esc(y.lap.slice(0, 5)) + '</span>' : ''}</span>
      <span class="s" style="color:var(--ink)">${y.mon.map(m => esc(m.ten) + ' × ' + fm(m.sl)).join(' · ')}</span>
      ${y.tt === 'Trả về sale' ? `<span class="nhac bad">Giang trả về: ${esc(y.ly)}. Bấm để sửa và gửi lại.</span>`
        : y.tt === 'Đã giao' && !y.bbbg ? '<span class="nhac bad">Vui lòng gửi Giang biên bản bàn giao có chữ ký khách (không ghi ngày).</span>'
        : y.tt === 'Đã giao' ? '<span class="nhac" style="color:var(--muted)">Giang đã nhận biên bản bàn giao</span>'
        : GHI[y.tt] ? `<span class="nhac" style="color:var(--muted)">${GHI[y.tt]}</span>` : ''}
    </button>`).join('') : '<div class="empty">Chưa có yêu cầu. Bấm “Gửi yêu cầu” khi khách được tặng quà hoặc cần lắp phụ kiện.</div>';
  }
  $('#qtList').onclick = e => {
    const b = e.target.closest('.bh-card'); if (!b) return;
    const y = QT.yc.find(r => r.id === b.dataset.id);
    if (y && (y.tt === 'Sale gửi' || y.tt === 'Trả về sale')) open(y);
    else if (y) toast('Yêu cầu đang ở bước ' + y.tt + '. Cần sửa vui lòng liên hệ Giang.');
  };

  /* ----- Form ----- */
  function open(y) {
    if (!QT) return;
    edit = y || null; dx = null;
    sel = y ? QT.cars.find(c => c.vin === y.sk) || { vin: y.sk, kh: y.kh, xe: y.lx, hd: '' } : null;
    mon = y ? y.mon.map(m => Object.assign({}, m)) : [];
    $('#qtTitle').textContent = y ? 'Sửa và gửi lại' : 'Yêu cầu quà tặng';
    $('#qtLyDo').hidden = !(y && y.tt === 'Trả về sale'); $('#qtLyDo').textContent = y ? 'Giang trả về: ' + y.ly : '';
    $('#qtFind').value = ''; $('#qtFind').disabled = !!y; $('#qtMonQ').value = '';
    $('#qtGhi').value = y ? y.ghi : ''; $('#qtLap').value = y ? iso(y.lap) : '';
    $('#qtDxName').textContent = y && y.dx ? 'Đã có đề xuất. Chọn lại nếu cần thay.' : '';
    $('#qtHuy').hidden = !y;
    cars(); veMon(); goiY();
    $('#qtDlg').hidden = false; document.body.style.overflow = 'hidden';
  }
  function close() { $('#qtDlg').hidden = true; document.body.style.overflow = ''; }
  $('#qtNew').onclick = () => open(null);
  $('#qtClose').onclick = close;
  $('#qtDlg').onclick = e => { if (e.target.id === 'qtDlg') close(); };

  function cars() {
    const q = norm($('#qtFind').value);
    if (sel && !q) {
      $('#qtCars').innerHTML = `<div class="car-opt sel"><b>${esc(sel.kh)}</b><span class="mono small">${esc(sel.vin)}</span><span class="small muted">${esc([sel.xe, sel.hd ? 'HĐ ' + sel.hd : ''].filter(Boolean).join(' · '))}</span></div>` +
        ($('#qtFind').disabled ? '' : '<button class="btn sm" type="button" id="qtDoiXe" style="align-self:flex-start">Đổi xe</button>');
      return;
    }
    const hit = QT.cars.filter(c => !q || norm(c.kh).includes(q) || c.vin.toLowerCase().includes(q)).slice(0, 12);
    $('#qtCars').innerHTML = hit.length ? hit.map(c => `<button type="button" class="car-opt" data-vin="${esc(c.vin)}">
        <b>${hl(c.kh, q)}</b><span class="mono small">${hl(c.vin, q)}</span><span class="small muted">${esc([c.xe, 'HĐ ' + c.hd].filter(Boolean).join(' · '))}</span></button>`).join('')
      : '<div class="hint">' + (q ? 'Không thấy xe phù hợp.' : 'Chưa có xe hóa đơn trong ' + QT.han + ' ngày.') + ' Xe chưa có trong app vui lòng báo Giang.</div>';
  }
  $('#qtFind').oninput = () => { sel = null; cars(); };
  $('#qtCars').onclick = e => {
    if (e.target.id === 'qtDoiXe') { sel = null; return cars(); }
    const b = e.target.closest('[data-vin]'); if (!b) return;
    sel = QT.cars.find(c => c.vin === b.dataset.vin); $('#qtFind').value = ''; cars();
  };

  /* Món: gõ để tìm trong danh mục kho; không có thì thêm tên tự gõ */
  function goiY() {
    const q = norm($('#qtMonQ').value);
    if (!q) { $('#qtMonKq').innerHTML = ''; return; }
    const co = mon.map(m => m.ma).filter(Boolean);
    const hit = QT.mon.filter(m => !co.includes(m.ma) && norm(m.ma + ' ' + m.ten).includes(q)).slice(0, 8);
    $('#qtMonKq').innerHTML = hit.map(m => `<button type="button" class="car-opt" data-ma="${esc(m.ma)}"><b>${hl(m.ten, q)}</b><span class="small muted"><span class="mono">${esc(m.ma)}</span> · ${esc(m.dvt)}${m.co ? '' : ' · <span style="color:var(--warn)">kho chưa có, Giang sẽ đặt</span>'}</span></button>`).join('')
      + `<button type="button" class="btn sm" data-tu="1" style="align-self:flex-start">+ Thêm “${esc($('#qtMonQ').value.trim())}”</button>`;
  }
  $('#qtMonQ').oninput = goiY;
  $('#qtMonKq').onclick = e => {
    const b = e.target.closest('[data-ma],[data-tu]'); if (!b) return;
    if (b.dataset.ma) { const m = QT.mon.find(x => x.ma === b.dataset.ma); mon.push({ ma: m.ma, ten: m.ten, sl: 1, gia: 0, tang: true }); }
    else { const t = $('#qtMonQ').value.trim(); if (!t) return; mon.push({ ma: '', ten: t, sl: 1, gia: 0, tang: true }); }
    $('#qtMonQ').value = ''; goiY(); veMon();
  };
  function veMon() {
    $('#qtMon').innerHTML = mon.length ? mon.map((m, i) => `<div class="part" style="gap:8px;padding:8px 10px">
        <div style="display:flex;align-items:center;gap:10px">
        <div style="flex:1;min-width:0"><b class="small">${esc(m.ten)}</b>${m.ma ? `<span class="mono small muted" style="display:block">${esc(m.ma)}</span>` : '<span class="small muted" style="display:block">món ngoài danh mục</span>'}</div>
        <div style="display:flex;align-items:center;gap:4px"><button class="btn sm" type="button" data-i="${i}" data-d="-1" aria-label="Bớt">−</button>
        <input class="inp mono" inputmode="decimal" data-sl="${i}" value="${fm(m.sl)}" style="width:52px;min-height:38px;text-align:center;padding:4px" aria-label="Số lượng">
        <button class="btn sm" type="button" data-i="${i}" data-d="1" aria-label="Thêm">+</button></div></div>
        <div style="display:flex;align-items:center;gap:8px"><input class="inp mono" inputmode="numeric" data-gia="${i}" value="${m.gia ? money(m.gia) : ''}" placeholder="Giá trên đề xuất" style="flex:1;min-height:38px;text-align:right" aria-label="Giá">
        <div class="pills" style="flex-wrap:nowrap"><button class="pill${m.tang !== false ? ' on' : ''}" type="button" data-tang="${i}" data-v="1">Tặng</button><button class="pill${m.tang === false ? ' on' : ''}" type="button" data-tang="${i}" data-v="0">Khách mua</button></div></div></div>`).join('')
      : '<div class="hint">Chưa chọn món nào.</div>';
  }
  $('#qtMon').onclick = e => {
    const t = e.target.closest('[data-tang]'); if (t) { mon[+t.dataset.tang].tang = t.dataset.v === '1'; return veMon(); }
    const b = e.target.closest('[data-d]'); if (!b) return;
    const m = mon[+b.dataset.i]; m.sl = Math.round((m.sl + +b.dataset.d) * 100) / 100;
    if (m.sl <= 0) mon.splice(+b.dataset.i, 1);
    veMon();
  };
  $('#qtMon').addEventListener('change', e => {
    if (e.target.dataset.gia != null) { const n = Number(String(e.target.value).replace(/[^\d]/g, '')) || 0; mon[+e.target.dataset.gia].gia = n; e.target.value = n ? money(n) : ''; return; }
    const i = e.target.dataset.sl; if (i == null) return;
    const n = Number(String(e.target.value).replace(',', '.')) || 0;
    if (n <= 0) mon.splice(+i, 1); else mon[+i].sl = n;
    veMon();
  });

  $('#qtDxBtn').onclick = () => $('#qtDxFile').click();
  $('#qtDxFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      if (/pdf/i.test(f.type)) {
        if (f.size > 8 * 1024 * 1024) return toast('File PDF quá lớn (tối đa 8 MB).', 1);
        dx = { b64: await fileToBase64(f), type: 'application/pdf' };
      } else dx = { b64: await shrinkImage(f, 2000, 0.85), type: 'image/jpeg' };
      $('#qtDxName').textContent = 'Đã chọn: ' + f.name;
    } catch (err) { toast(err, 1); }
  };

  $('#qtSend').onclick = () => {
    if (!sel) return toast('Vui lòng chọn xe.', 1);
    if (!mon.length) return toast('Vui lòng chọn ít nhất 1 món.', 1);
    if (!dx && !(edit && edit.dx)) return toast('Vui lòng đính kèm ảnh/PDF đề xuất bán hàng.', 1);
    busy($('#qtSend'), 'Đang gửi', async () => {
      try {
        QT = await call('khoYcGui', auth, { vin: sel.vin, lap: vn($('#qtLap').value), mon, ghi: $('#qtGhi').value, deXuat: dx }, edit ? edit.id : null);
        close(); render(); toast('Đã gửi. Cảm ơn anh/chị.');
      } catch (e) { if (/PIN/.test(String(e))) return pinLoi(e); toast(e, 1); }
    });
  };
  $('#qtHuy').onclick = () => {
    if (!edit || !confirm('Hủy yêu cầu này?')) return;
    busy($('#qtHuy'), 'Đang hủy', async () => {
      try { QT = await call('khoYcHuy', auth, edit.id); close(); render(); toast('Đã hủy yêu cầu.'); }
      catch (e) { toast(e, 1); }
    });
  };
})();
