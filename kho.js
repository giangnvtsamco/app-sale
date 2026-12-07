/* Tab Kho PK · trang Quản lý Phòng Kinh Doanh (v1.17)
 * Tồn kho phụ kiện, quà tặng · nhập hàng (P.DV giao) · xuất tặng khách qua sale, đưa Marketing, dùng nội bộ
 * · Biên bản bàn giao, Giấy đề nghị xuất hóa đơn, Phiếu đề xuất mua hàng hóa (A4) · kiểm kho tháng 6, tháng 12.
 * CCCD, địa chỉ khách chỉ để in: giữ trong trang này, không gửi lên máy chủ, tải lại trang là mất.
 * Dùng chung: PIN, call, $, $$, esc, toast, busy, norm, store, openDlg, closeDlg, showLogin (quanly.html + samco-core),
 * ttBangChu (totrinh.js). */
(() => {
  let VT = 'all', K = null, SUB = 'ton', XL = 'sale', soF = 'all', DOT = null, DF = 'chua';
  const fm = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('vi-VN');
  const nb = s => Number(String(s == null ? '' : s).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')) || 0;
  const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  const iso = d => { const m = String(d || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
  const vn = v => v ? v.split('-').reverse().join('/') : '';
  const bangChu = n => (window.ttBangChu ? window.ttBangChu(n) : fm(n) + ' đồng');
  const LOAI_CHIP = { dauky: 'mute', nhap: 'ok', sale: 'acc', mkt: 'acc', noibo: 'acc', dieuchinh: 'warn', demua: 'mute', chuyen: 'mute' };
  const CHO = [['kho', 'Kho phụ kiện'], ['tu', 'Tủ trưng bày'], ['xe', 'Xe trưng bày'], ['dv', 'Kho dịch vụ']];
  let SUA = null; // sửa số trên bảng tồn: { ma: {kho, tu, xe, dv} }
  let YF = 'cho';  // lọc yêu cầu sale: cho | all

  /** Hộp hỏi trong trang (không dùng confirm/prompt của trình duyệt) · nhap: tên ô nhập (có thì trả chữ, không thì trả true) */
  function hoi(txt, nhap, ok) {
    return new Promise(res => {
      $('#khHoiTxt').textContent = txt; $('#khHoiIn').hidden = !nhap; $('#khHoiIn').value = ''; $('#khHoiIn').placeholder = nhap || '';
      $('#khHoiOk').textContent = ok || 'Đồng ý';
      const xong = v => { $('#khHoiOk').onclick = $('#khHoiNo').onclick = null; closeDlg('khHoiDlg'); res(v); };
      $('#khHoiOk').onclick = () => xong(nhap ? $('#khHoiIn').value.trim() : true);
      $('#khHoiNo').onclick = () => xong(null);
      openDlg('khHoiDlg'); if (nhap) setTimeout(() => $('#khHoiIn').focus(), 50);
    });
  }
  async function api(fn, ...a) {
    try { return await call(fn, PIN, ...a); }
    catch (e) { if (/PIN/.test(String(e))) { try { sessionStorage.removeItem('appsale_admin'); } catch (x) {} toast(e, 1); showLogin(); } throw e; }
  }
  function nap(d) { ['ton', 'phieu', 'cho', 'daDx', 'dot', 'loai', 'dm', 'giay', 'yc', 'sales'].forEach(k => { if (d && k in d) K[k] = d[k]; }); }

  /* ---------- Tải ---------- */
  async function open() {
    if (K) return draw();
    $('#khBody').innerHTML = '<div class="loading"><span class="spin"></span>Đang tải…</div>';
    try {
      K = await api('khoInit');
      $('#khBody').innerHTML = '';
      $('#khMain').hidden = false;
      const dang = K.dot.find(d => d.tt === 'Đang kiểm');
      if (dang && /kiem/.test(location.hash)) SUB = 'kiem';
      draw();
    } catch (e) { $('#khBody').innerHTML = `<div class="empty">${esc(e)}</div>`; }
  }
  window.khoOpen = open;
  /* Tải lại toàn bộ (VD: sale vừa gửi yêu cầu mới) · giữ nguyên mục đang xem */
  window.khoTaiLai = async () => { if (!K) return open(); try { nap(await api('khoInit')); draw(); } catch (e) { toast(e, 1); } };
  function draw() {
    const dang = K.dot.find(d => d.tt === 'Đang kiểm');
    $$('#khSub .pill').forEach(p => p.classList.toggle('on', p.dataset.s === SUB));
    $('#khSub [data-s="kiem"]').innerHTML = 'Kiểm kho' + (dang ? ' <span class="chip warn" style="margin-left:4px">đang kiểm</span>' : '');
    $('#khSub [data-s="so"]').textContent = 'Lịch sử · ' + K.phieu.filter(p => p.tt !== 'Hủy').length;
    const cho = K.cho.dv.length + K.cho.xk.length;
    $('#khSub [data-s="nhap"]').innerHTML = 'Nhập hàng' + (K.cho.dv.length ? ` <span class="chip warn" style="margin-left:4px">${K.cho.dv.length}</span>` : '');
    $('#khSub [data-s="xuat"]').innerHTML = 'Xuất kho' + (K.cho.xk.length ? ` <span class="chip warn" style="margin-left:4px">${K.cho.xk.length}</span>` : '');
    const ycCho = (K.yc || []).filter(y => y.tt === 'Sale gửi').length;
    $('#khSub [data-s="yc"]').innerHTML = 'Yêu cầu' + (ycCho ? ` <span class="chip warn" style="margin-left:4px">${ycCho}</span>` : '');
    ['ton', 'yc', 'nhap', 'xuat', 'mua', 'kiem', 'so'].forEach(s => { $('#kh_' + s).hidden = s !== SUB; });
    ({ ton: drawTon, yc: drawYc, nhap: drawNhap, xuat: drawXuat, mua: drawMua, kiem: drawKiem, so: drawSo })[SUB]();
    void cho;
  }
  $('#khSub').onclick = e => { const p = e.target.closest('.pill'); if (!p || !K) return; SUB = p.dataset.s; draw(); };

  /* ---------- Đọc file Bravo (Báo cáo tồn kho .xls/.xlsx) ---------- */
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no('Không tải được bộ đọc Excel. Vui lòng thử lại.'); document.head.appendChild(s); });
  }
  async function docBravo(file) {
    await loadXlsx();
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    for (const n of wb.SheetNames) {
      const a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' });
      const hi = a.findIndex(r => r.some(c => norm(c) === 'ma so') && r.some(c => /^ten (mat )?hang/.test(norm(c))));
      if (hi < 0) continue;
      const h = a[hi].map(norm), h2 = (a[hi + 1] || []).map(norm);
      const col = (re, arr) => (arr || h).findIndex(c => re.test(c));
      const cMa = col(/^ma so$/), cTen = col(/^ten (mat )?hang/), cDvt = col(/^dvt$|^don vi/);
      let cSl = col(/^so luong$/, h2), cGia = col(/^don gia$/, h2), start = hi + 2;
      if (cSl < 0) { cSl = col(/^(ton kho|so luong|ton)$/); cGia = col(/^don gia$/); start = hi + 1; }
      if (cMa < 0 || cSl < 0) continue;
      const rows = [];
      for (let i = start; i < a.length; i++) {
        const r = a[i], ma = String(r[cMa] || '').trim();
        if (!ma || !/^[A-Za-z0-9][A-Za-z0-9._-]{2,}$/.test(ma)) continue;
        rows.push({ ma: ma.toUpperCase(), ten: String(r[cTen] || '').trim(), dvt: cDvt >= 0 ? String(r[cDvt] || '').trim() : '', sl: Number(r[cSl]) || 0, gia: cGia >= 0 ? Number(r[cGia]) || 0 : 0 });
      }
      if (rows.length) return rows;
    }
    throw 'Không thấy bảng tồn kho trong file (cần cột "Mã số", "Tên mặt hàng", "Số lượng").';
  }
  window.khoDocBravo = docBravo; // để kiểm thử

  /* ---------- 1 · Tồn kho ---------- */
  function drawTon() {
    const coDk = K.phieu.some(p => p.loai === 'dauky' && p.tt !== 'Hủy');
    $('#khDk').hidden = coDk;
    $('#khTonBox').hidden = !coDk;
    if (!coDk) return;
    const co = K.ton.filter(t => t.ton > 0);
    const thang = new Date().getMonth() + 1, nam = new Date().getFullYear();
    const pThang = K.phieu.filter(p => p.tt !== 'Hủy' && ['sale', 'mkt', 'noibo'].includes(p.loai) && +p.ngay.slice(3, 5) === thang && +p.ngay.slice(6) === nam);
    $('#khK1').textContent = co.length;
    $('#khK2').textContent = fm(co.reduce((t, x) => t + x.ton, 0));
    $('#khK3').textContent = fm(Math.round(co.reduce((t, x) => t + x.ton * (x.gia || 0), 0) / 1e6 * 10) / 10) + ' tr';
    $('#khK4').textContent = pThang.length;
    const q = norm($('#khTonQ').value), am = $('#khTonAm').checked;
    const sum = k => K.ton.reduce((t, x) => t + (x.cho[k] > 0 ? x.cho[k] : 0), 0);
    $('#khTonVt').innerHTML = [['all', 'Mọi chỗ', K.ton.reduce((t, x) => t + Math.max(0, x.ton), 0)]].concat(CHO.map(c => [c[0], c[1], sum(c[0])]))
      .map(c => `<button class="pill${VT === c[0] ? ' on' : ''}" type="button" data-vt="${c[0]}">${c[1]} · ${fm(c[2])}</button>`).join('');
    let ds = K.ton.filter(t => SUA ? true : VT !== 'all' ? t.cho[VT] !== 0 : am ? true : t.ton !== 0 || CHO.some(c => t.cho[c[0]]));
    $('#khSuaBtn').hidden = !!SUA; $('#khSuaBar').hidden = !SUA; $('#khCcBtn').hidden = !!SUA;
    if (SUA) $('#khSuaN').textContent = Object.keys(SUA).filter(m => suaDoi(m)).length ? Object.keys(SUA).filter(m => suaDoi(m)).length + ' mã đã sửa' : 'Gõ số mới vào ô, xong bấm Lưu';
    if (q) ds = ds.filter(t => norm(t.ma + ' ' + t.ten).includes(q));
    const o = (n, dam) => `<td class="mono" style="text-align:right;${dam ? 'font-weight:800;' : ''}${n < 0 ? 'color:var(--bad)' : !n ? 'color:var(--muted)' : ''}">${n ? fm(n) : '·'}</td>`;
    const inp = (t, k) => { const v = SUA[t.ma] && k in SUA[t.ma] ? SUA[t.ma][k] : t.cho[k] || ''; const d = SUA[t.ma] && k in SUA[t.ma] && nb(v) !== (t.cho[k] || 0);
      return `<td style="text-align:right;padding:4px"><input class="inp mono kh-sua${d ? ' doi' : ''}" inputmode="decimal" data-ma="${esc(t.ma)}" data-k="${k}" value="${esc(String(v))}" placeholder="0"></td>`; };
    if (SUA) { $('#khTonBody').innerHTML = ds.length ? ds.map(t => `<tr><td class="mono small">${esc(t.ma)}</td><td>${esc(t.ten)}<span class="sub2">${esc(t.dvt)}</span></td>
      ${CHO.map(c => inp(t, c[0])).join('')}<td class="mono" style="text-align:right;font-weight:800" data-tong="${esc(t.ma)}">${fm(suaTong(t))}</td><td></td></tr>`).join('')
      : '<tr><td colspan="8"><div class="empty">Không có mã phù hợp.</div></td></tr>'; return; }
    $('#khTonBody').innerHTML = ds.length ? ds.map(t => `<tr data-ma="${esc(t.ma)}" style="cursor:pointer">
      <td class="mono small">${esc(t.ma)}</td><td>${esc(t.ten)}<span class="sub2">${esc(t.dvt)}${t.cuoi ? ' · lần cuối ' + esc(t.cuoi) : ''}</span></td>
      ${CHO.map(c => o(t.cho[c[0]], VT === c[0])).join('')}${o(t.ton, VT === 'all')}
      <td class="mono small" style="text-align:right">${t.gia ? fm(Math.round(t.ton * t.gia)) : '—'}</td></tr>`).join('')
      : `<tr><td colspan="8"><div class="empty">${q ? 'Không có mã phù hợp.' : 'Không có hàng ở chỗ này.'}</div></td></tr>`;
    const dk = K.phieu.filter(p => p.loai === 'dauky' && p.tt !== 'Hủy')[0];
    $('#khTonNote').textContent = dk ? `Tồn đầu kỳ: ${dk.cc} (${dk.ghi}). Tồn = đầu kỳ + nhập − xuất ± điều chỉnh sau kiểm kho.` : '';
  }
  $('#khTonQ').oninput = drawTon; $('#khTonAm').onchange = drawTon;
  /* Sửa số ngay trên bảng: gõ số đang có ở từng chỗ → Lưu = 1 phiếu Điều chỉnh cho phần chênh */
  const tonMa = ma => K.ton.find(x => x.ma === ma);
  const suaTong = t => CHO.reduce((s, c) => s + (SUA[t.ma] && c[0] in SUA[t.ma] ? nb(SUA[t.ma][c[0]]) : t.cho[c[0]] || 0), 0);
  const suaDoi = ma => { const t = tonMa(ma), o = SUA[ma]; return t && o && CHO.some(c => c[0] in o && nb(o[c[0]]) !== (t.cho[c[0]] || 0)); };
  $('#khSuaBtn').onclick = () => { SUA = {}; VT = 'all'; drawTon(); toast('Gõ số mới vào ô, xong bấm Lưu'); };
  $('#khSuaHuy').onclick = () => { SUA = null; drawTon(); };
  $('#khTonBody').addEventListener('input', e => {
    const i = e.target.closest('.kh-sua'); if (!i || !SUA) return;
    const ma = i.dataset.ma, t = tonMa(ma); (SUA[ma] = SUA[ma] || {})[i.dataset.k] = i.value;
    i.classList.toggle('doi', nb(i.value) !== (t.cho[i.dataset.k] || 0));
    const td = $(`[data-tong="${CSS.escape(ma)}"]`); if (td) td.textContent = fm(suaTong(t));
    const n = Object.keys(SUA).filter(m => suaDoi(m)).length; $('#khSuaN').textContent = n ? n + ' mã đã sửa' : 'Gõ số mới vào ô, xong bấm Lưu';
  });
  $('#khTonBody').addEventListener('keydown', e => {
    const i = e.target.closest('.kh-sua'); if (!i || e.key !== 'Enter') return; e.preventDefault();
    const all = $$('#khTonBody .kh-sua'), k = all.indexOf ? all.indexOf(i) : Array.prototype.indexOf.call(all, i); const nx = all[k + 4] || all[k + 1]; if (nx) { nx.focus(); nx.select(); }
  });
  $('#khSuaLuu').onclick = () => busy($('#khSuaLuu'), 'Đang lưu', async () => {
    const items = Object.keys(SUA || {}).filter(suaDoi).map(ma => { const o = { ma }; CHO.forEach(c => { if (c[0] in SUA[ma]) o[c[0]] = nb(SUA[ma][c[0]]); }); return o; });
    if (!items.length) { SUA = null; drawTon(); return toast('Chưa có số nào thay đổi.'); }
    const ghi = await hoi(`Lưu số mới cho ${items.length} mã? App ghi 1 phiếu điều chỉnh phần chênh để còn xem lại.`, 'Ghi chú (không bắt buộc)', 'Lưu');
    if (ghi == null) return;
    try { const d = await api('khoSuaTon', items, ghi); nap(d); SUA = null; toast('Đã lưu · ' + d.id); draw(); } catch (e) { toast(e, 1); }
  });
  $('#khTonVt').onclick = e => { const p = e.target.closest('[data-vt]'); if (p) { VT = p.dataset.vt; drawTon(); } };
  /* Chuyển chỗ (VD: đem từ Kho PK lên Tủ trưng bày) · tổng tồn không đổi */
  let CC = null;
  $('#khCcBtn').onclick = () => { dmList(); CC = { tu: 'kho', den: 'tu', ghi: '', dong: [{}] }; veCc(); openDlg('khCcDlg'); };
  function veCc() {
    $('#khCcTu').innerHTML = $('#khCcDen').innerHTML = CHO.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('');
    $('#khCcTu').value = CC.tu; $('#khCcDen').value = CC.den; $('#khCcGhi').value = CC.ghi;
    CC.vt = CC.tu;
    bangMon($('#khCcTbl'), CC, ['cho']);
  }
  $('#khCcTu').onchange = () => { CC.tu = $('#khCcTu').value; veCc(); };
  $('#khCcDen').onchange = () => { CC.den = $('#khCcDen').value; };
  $('#khCcGhi').oninput = () => { CC.ghi = $('#khCcGhi').value; };
  $('#khCcThem').onclick = () => { CC.dong.push({}); veCc(); };
  $('#khCcLuu').onclick = () => busy($('#khCcLuu'), 'Đang lưu', async () => {
    const gui = choAm => api('khoLuu', { loai: 'chuyen', tu: CC.tu, den: CC.den, ghi: CC.ghi, dong: dongCo(CC), choAm });
    try {
      let d;
      try { d = await gui(false); } catch (e) { const m = String(e).match(/^THIEU:(.*)$/); if (!m) throw e; closeDlg('khCcDlg'); if (!(await hoi(m[1] + ' Vẫn chuyển?', '', 'Vẫn chuyển'))) return openDlg('khCcDlg'); d = await gui(true); }
      nap(d); closeDlg('khCcDlg'); toast('Đã chuyển chỗ · ' + d.id); draw();
    } catch (e) { toast(e, 1); }
  });
  $('#khTonBody').onclick = e => { if (SUA) return; const tr = e.target.closest('tr[data-ma]'); if (!tr) return; SUB = 'so'; $('#khSoQ').value = tr.dataset.ma; soF = 'all'; draw(); };
  $('#khDkNgay').value = today();
  $('#khDkFile').onchange = () => napBravo($('#khDkFile'), false);
  $('#khDkLai').onclick = () => { SUB = 'ton'; $('#khDk').hidden = false; $('#khDkFile').value = ''; $('#khDkFile').click(); };
  $('#khDkLaiFile').onchange = () => napBravo($('#khDkLaiFile'), true);
  async function napBravo(inp, thay) {
    const f = inp.files[0]; if (!f) return;
    const st = $('#khDkKq');
    try {
      st.innerHTML = '<span class="spin"></span> Đang đọc file…';
      const rows = await docBravo(f);
      st.textContent = `Đọc được ${rows.length} mã · tổng ${fm(rows.reduce((t, r) => t + r.sl, 0))} món. Đang lưu…`;
      const d = await api('khoNapDauKy', rows, vn($('#khDkNgay').value || today()), thay);
      nap(d); st.textContent = ''; toast(`Đã nạp tồn đầu kỳ · ${rows.length} mã`); draw();
    } catch (e) {
      st.textContent = '';
      if (String(e) === 'Đã có tồn đầu kỳ.') return toast('Đã có tồn đầu kỳ. Dùng "Nạp lại file Bravo" nếu muốn thay.', 1);
      toast(e, 1);
    } finally { inp.value = ''; }
  }

  /* ---------- Bảng món (dùng chung nhập, xuất, đề xuất mua) ---------- */
  // F = { dong: [{ma, ten, dvt, sl, gia, vat, tru, ghi}] } · cot: cột hiện thêm (gia, vat, tru, ghi)
  function maInfo(ma) {
    ma = String(ma || '').trim().toUpperCase();
    const t = K.ton.find(x => x.ma === ma), d = K.dm.find(x => x.ma === ma);
    return t || d ? { ma, ten: (t && t.ten) || d.ten, dvt: (t && t.dvt) || (d && d.dvt) || '', ton: t ? t.ton : null, cho: t ? t.cho : null, gia: t ? t.gia : d.gia, giaBan: (d && d.gia) || (t && t.giaBan) || (t && t.gia) || 0 } : null;
  }
  /* Gợi ý mã SP (goiy.js, thay datalist tự đóng): mã còn trong kho + danh mục PK */
  const nguonMa = () => { const seen = {}, o = []; K.ton.forEach(t => { seen[t.ma] = 1; o.push({ ma: t.ma, ten: t.ten, phu: 'tồn ' + fm(t.ton) }); }); K.dm.forEach(d => { if (!seen[d.ma]) o.push({ ma: d.ma, ten: d.ten, phu: 'chưa có trong kho' }); }); return o; };
  function bangMon(box, F, cot, onChange) {
    if (!box.dataset.gy && window.goiYMa) { box.dataset.gy = '1'; window.goiYMa(box, 'input[data-k="ma"]', nguonMa); }
    const C = [['ma', 'Mã SP', 130], ['ten', 'Tên', 0], ['dvt', 'ĐVT', 56], ['sl', 'SL', 52, 1]]
      .concat(cot.includes('gia') ? [['gia', cot.includes('vat') ? 'Đơn giá chưa VAT' : 'Đơn giá', 104, 1]] : [])
      .concat(cot.includes('vat') ? [['vat', 'Thuế %', 54, 1]] : [])
      .concat(cot.includes('ghi') ? [['ghi', 'Ghi chú', 120]] : [])
      .concat(cot.includes('vt') ? [['vt', cot.includes('tru') ? 'Lấy từ' : 'Để ở', 92]] : []);
    const choTxt = c => c ? CHO.filter(x => c[x[0]]).map(x => x[1] + ' ' + fm(c[x[0]])).join(' · ') || 'hết hàng' : '';
    const draw1 = () => {
      if (cot.includes('vat')) F.dong.forEach(r => { if (r.vat == null) r.vat = K.giay.thue; });
      const minW = 24 + 34 + (cot.includes('tru') ? (cot.includes('ngoai') ? 112 : 60) : 0) + C.reduce((t, c) => t + (c[2] || 150), 0);
      box.innerHTML = `<div class="tbl-wrap"><table class="tbl tted" style="min-width:${minW}px"><thead><tr><th style="width:24px">#</th>` +
        C.map(c => `<th${c[2] ? ` style="width:${c[2]}px"` : ''}>${c[1]}</th>`).join('') + (cot.includes('tru') ? (cot.includes('ngoai') ? '<th style="width:112px">Hàng</th>' : '<th style="width:60px">Trừ kho</th>') : '') + '<th style="width:34px"></th></tr></thead><tbody>' +
        F.dong.map((r, i) => {
          const inf = maInfo(r.ma), ton = inf && inf.ton != null ? inf.ton : null;
          return `<tr><td class="muted small">${i + 1}</td>` + C.map(c => {
            const v = r[c[0]];
            if (c[0] === 'vt') return `<td><select class="inp" data-r="${i}" data-k="vt">${CHO.map(x => `<option value="${x[0]}"${(r.vt || 'kho') === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></td>`;
            return `<td><input class="inp${c[3] ? ' mono' : ''}" data-r="${i}" data-k="${c[0]}" value="${esc(c[3] ? (v ? fm(v) : '') : (v == null ? '' : v))}"${c[3] ? ' inputmode="decimal" style="text-align:right"' : ''}${c[0] === 'ma' ? ' autocomplete="off" data-gy="1"' : ''}>` +
              (c[0] === 'ma' && r.ma ? `<span class="sub2" style="${ton == null ? 'color:var(--warn)' : (cot.includes('tru') || cot.includes('cho')) && r.tru !== false && ((inf.cho || {})[F.vt || r.vt || 'kho'] || 0) < (r.sl || 0) ? 'color:var(--bad)' : ''}">${ton == null ? 'Không có trong kho' : esc(choTxt(inf.cho))}</span>` : '') + '</td>';
          }).join('') + (cot.includes('tru') ? (cot.includes('ngoai') ? `<td><select class="inp" data-r="${i}" data-k="nguon" style="min-width:104px"><option value="kho"${r.ngoai ? '' : r.tru !== false ? ' selected' : ''}>Trừ kho</option><option value="ngoai"${r.ngoai ? ' selected' : ''}>Mua ngoài</option><option value="khong"${!r.ngoai && r.tru === false ? ' selected' : ''}>Không trừ</option></select></td>`
            : `<td style="text-align:center"><input type="checkbox" data-r="${i}" data-k="tru"${r.tru !== false ? ' checked' : ''}></td>`) : '') +
            `<td><button class="btn sm" type="button" data-del="${i}" title="Bỏ dòng">✕</button></td></tr>`;
        }).join('') + '</tbody></table></div>';
      onChange && onChange();
    };
    box.oninput = e => {
      const t = e.target, i = +t.dataset.r, k = t.dataset.k; if (k == null) return;
      const r = F.dong[i];
      if (k === 'tru') { r.tru = t.checked; return draw1(); }
      if (k === 'nguon') { r.ngoai = t.value === 'ngoai'; r.tru = t.value !== 'khong'; return draw1(); }
      if (k === 'vt') { r.vt = t.value; return draw1(); }
      const C1 = C.find(c => c[0] === k);
      r[k] = C1 && C1[3] ? nb(t.value) : t.value;
      if (k === 'ma') {
        const inf = maInfo(t.value);
        if (inf) { r.ma = inf.ma; r.ten = inf.ten; r.dvt = inf.dvt || r.dvt; r.sl = r.sl || 1; r.gia = cot.includes('vat') ? inf.giaBan : inf.gia; if (cot.includes('vat') && r.vat == null) r.vat = K.giay.thue; if (cot.includes('tru')) { r.tru = inf.ton != null; if (inf.cho) { const sl = r.sl || 1; r.vt = inf.cho.kho >= sl ? 'kho' : CHO.map(x => x[0]).sort((a, b) => inf.cho[b] - inf.cho[a])[0]; } } return draw1(); }
      }
      onChange && onChange();
    };
    box.onchange = e => { if (e.target.tagName === 'SELECT') return; const t = e.target; if (t.classList.contains('mono') && t.dataset.k && t.dataset.k !== 'vat') t.value = nb(t.value) ? fm(nb(t.value)) : ''; };
    box.onclick = e => { const d = e.target.closest('[data-del]'); if (!d) return; F.dong.splice(+d.dataset.del, 1); if (!F.dong.length) F.dong.push({}); draw1(); };
    draw1();
    return draw1;
  }
  const dongCo = F => F.dong.filter(r => (r.ma || r.ten) && (r.sl || 0) > 0);
  /** PK ngoài: 2 ký tự đầu mã SP = đơn vị cung cấp (VD: VT-… Vạn Thống, NS-… Ngôi Sao) · bảng KHO_NCC_MA ở _CauHinh */
  const nccTuMa = dong => { const M = (K.giay && K.giay.nccMa) || {}; for (const r of dong || []) { const m = String(r.ma || '').toUpperCase().match(/^([A-Z0-9]{2})-/); if (m && M[m[1]]) return M[m[1]]; } return ''; };
  function dmList() {
    const seen = {}, o = [];
    K.ton.forEach(t => { seen[t.ma] = 1; o.push(`<option value="${esc(t.ma)}">${esc(t.ten)} · tồn ${fm(t.ton)}</option>`); });
    K.dm.forEach(d => { if (!seen[d.ma]) o.push(`<option value="${esc(d.ma)}">${esc(d.ten)}</option>`); });
    $('#khDm').innerHTML = o.join('');
  }

  /* ---------- 2 · Nhập hàng ---------- */
  let NH = null;
  function moiNhap(nguon) { NH = { nguon: nguon || (NH && NH.nguon) || 'vf', ngay: today(), cc: '', ncc: '', ghi: '', dong: [{}] }; }
  function drawNhap() {
    dmList();
    if (!NH) moiNhap();
    $('#khNhCho').innerHTML = K.cho.dv.length ? K.cho.dv.map(p => `<div class="card flat" style="padding:10px 12px;display:flex;flex-direction:column;gap:6px">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>${esc(p.vv || 'Phiếu đặt hàng P.DV')}</b><span class="mono small muted">${esc(p.id)} · ${esc(p.ngay)}</span></div>
        <div class="small">${p.dong.map(x => `${esc(x.ten || x.ma)} <span class="muted">· đặt ${fm(x.sl)}${x.da ? ', đã nhận ' + fm(x.da) : ''}</span>${x.con ? ` <b>· còn ${fm(x.con)}</b>` : ' <span class="chip ok">đủ</span>'}`).join('<br>')}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm pri" type="button" data-nhan="${esc(p.id)}">Nhận hàng</button><button class="btn sm" type="button" data-mua="${esc(p.id)}">Làm phiếu đề xuất mua</button></div></div>`).join('')
      : '<div class="empty small">Không có phiếu đặt hàng P.DV nào đang chờ hàng.</div>';
    $$('#khNhNguon .pill').forEach(p => p.classList.toggle('on', p.dataset.n === NH.nguon));
    $('#khNhNccBox').hidden = NH.nguon !== 'ngoai'; $('#khNhChoBox').hidden = NH.nguon !== 'vf';
    $('#khNhCcL').textContent = NH.nguon === 'ngoai' ? 'Căn cứ (đề xuất bán hàng / khách, xe sale yêu cầu lắp)' : 'Căn cứ (phiếu đặt hàng P.DV)';
    $('#khNhHint').textContent = NH.nguon === 'ngoai' ? 'PK ngoài: cuối tháng NCC xuất hóa đơn → vào "Đề xuất mua" gom các lần nhập trong tháng để làm phiếu thanh toán.' : 'PK VinFast: P.DV đặt, nhập và thanh toán. App chỉ cộng kho để theo dõi tồn.';
    $('#khNhNgay').value = NH.ngay; $('#khNhCc').value = NH.cc; $('#khNhGhi').value = NH.ghi; $('#khNhNcc').value = NH.ncc;
    const goiNcc = () => { if (NH.nguon === 'ngoai' && !NH.ncc) { const n = nccTuMa(NH.dong); if (n) { NH.ncc = n; $('#khNhNcc').value = n; } } };
    goiNcc(); $('#khNhNcc').value = NH.ncc;
    bangMon($('#khNhTbl'), NH, ['gia', 'vt'], goiNcc);
  }
  $('#khNhCho').onclick = e => {
    const b = e.target.closest('[data-nhan]'), m = e.target.closest('[data-mua]');
    const id = (b || m || {}).dataset; if (!id) return;
    const p = K.cho.dv.find(x => x.id === (b ? b.dataset.nhan : m.dataset.mua)); if (!p) return;
    if (b) {
      NH = { nguon: 'vf', ngay: today(), cc: p.id, ncc: '', ghi: '', dong: p.dong.filter(x => x.con > 0).map(x => ({ ma: x.ma, ten: x.ten, dvt: x.dvt || (maInfo(x.ma) || {}).dvt || '', sl: x.con, gia: x.gia })) };
      drawNhap(); toast('Đã điền hàng còn chờ · sửa số lượng thực nhận rồi bấm Lưu');
      $('#khNhForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else { MU = { ngay: iso(p.ngay) || today(), ghi: '', dong: p.dong.map(x => ({ ma: x.ma, ten: x.ten, dvt: x.dvt || (maInfo(x.ma) || {}).dvt || '', sl: x.sl, gia: x.gia, ghi: '' })) }; SUB = 'mua'; draw(); }
  };
  ['Ngay', 'Cc', 'Ghi', 'Ncc'].forEach(k => $('#khNh' + k).addEventListener('input', () => { NH[k.toLowerCase()] = $('#khNh' + k).value; }));
  $('#khNhNguon').onclick = e => { const p = e.target.closest('.pill'); if (!p || p.dataset.n === NH.nguon) return; NH.nguon = p.dataset.n; if (NH.nguon === 'ngoai' && /^DV-/.test(NH.cc)) NH.cc = ''; drawNhap(); };
  $('#khNhLuu').onclick = () => busy($('#khNhLuu'), 'Đang lưu', async () => {
    try {
      const d = await api('khoLuu', { loai: 'nhap', nguon: NH.nguon, ncc: NH.ncc, ngay: vn(NH.ngay), cc: NH.cc, ghi: NH.ghi, dong: dongCo(NH).map(r => Object.assign({}, r, { tru: true })) });
      nap(d); toast('Đã nhập kho · ' + d.id); moiNhap(); draw();
    } catch (e) { toast(e, 1); }
  });
  $('#khNhMoi').onclick = () => { moiNhap(); drawNhap(); };

  /* ---------- Yêu cầu: sale lắp đặt / tặng khách (app hoặc Zalo) · Marketing (tờ trình đã ký) ----------
   * Sale: Sale gửi → Đã đặt hàng → Lắp xong (xuất; món mua ngoài tự ghi nhập) → Đã nhận BBBG → In ĐNXHĐ, gửi kế toán → Hoàn tất
   * Marketing: tờ trình → Đặt NCC ngoài / P.DV → Nhập hàng → Giao Marketing → Hoàn tất */
  const YC_CHIP = { 'Sale gửi': 'warn', 'Đã đặt hàng': 'acc', 'Đã nhập': 'acc', 'Đã giao': 'acc', 'Hoàn tất': 'ok', 'Trả về sale': 'bad', 'Hủy': 'mute' };
  const laMkt = y => y.nguon === 'Marketing';
  const ycCho = y => ['Sale gửi', 'Đã đặt hàng', 'Đã nhập'].includes(y.tt);
  const YC_LOC = {
    cho: ['Đang chờ', ycCho],
    bbbg: ['Chờ BBBG', y => y.tt === 'Đã giao' && !y.bbbg],
    kt: ['Chờ gửi kế toán', y => y.tt === 'Đã giao' && !!y.bbbg],
    all: ['Tất cả', () => true]
  };
  const thue = () => K.giay.thue || 0;
  function drawYc() {
    const all = (K.yc || []).filter(y => YF === 'all' || y.tt !== 'Hủy'), ds = all.filter(YC_LOC[YF][1]);
    $('#khYcF').innerHTML = Object.keys(YC_LOC).map(k => `<button class="pill${YF === k ? ' on' : ''}" type="button" data-f="${k}">${YC_LOC[k][0]} · ${(K.yc || []).filter(YC_LOC[k][1]).length}</button>`).join('');
    $('#khYcList').innerHTML = ds.length ? ds.map(y => {
      const xong = ['Đã giao', 'Hoàn tất', 'Hủy'].includes(y.tt);
      const mon = y.mon.map(m => { const inf = maInfo(m.ma), ton = inf && inf.ton != null ? inf.ton : 0;
        return `<div style="display:flex;justify-content:space-between;gap:8px"><span>${esc(m.ten)} <span class="mono small muted">${esc(m.ma || '')}</span>${m.gia ? ` <span class="mono small">· ${fm(m.gia)} đ</span>` : ''}${m.tang === false ? ' <span class="chip mute">Khách mua</span>' : ''}</span>
          <span class="mono small" style="white-space:nowrap">× ${fm(m.sl)} ${xong ? '' : !m.ma ? '<span class="chip mute">ngoài</span>' : ton >= m.sl ? '<span class="chip ok">có ' + fm(ton) + '</span>' : '<span class="chip bad">tồn ' + fm(ton) + '</span>'}</span></div>`; }).join('');
      const nut = [];
      if (y.dx) nut.push(`<button class="btn sm" type="button" data-a="dx">${laMkt(y) ? 'Xem tờ trình' : 'Xem đề xuất'}</button>`);
      if (laMkt(y)) {
        if (y.tt === 'Sale gửi') nut.push('<button class="btn sm pri" type="button" data-a="dat-ngoai">Đặt NCC ngoài</button><button class="btn sm" type="button" data-a="dat-pdv">Đặt qua P.DV</button>');
        if (['Đã đặt hàng', 'Đã nhập'].includes(y.tt)) nut.push(`<button class="btn sm${y.tt === 'Đã đặt hàng' ? ' pri' : ''}" type="button" data-a="nhap">Nhập hàng</button><button class="btn sm${y.tt === 'Đã nhập' ? ' pri' : ''}" type="button" data-a="giao">Giao Marketing</button>`);
      } else {
        if (y.tt === 'Sale gửi') nut.push('<button class="btn sm" type="button" data-a="dat-ngoai">Đã đặt hàng</button>');
        if (ycCho(y)) nut.push('<button class="btn sm pri" type="button" data-a="lap">Lắp xong · xuất</button>');
        if (['Đã giao', 'Hoàn tất'].includes(y.tt)) {
          nut.push(`<button class="btn sm${y.bbbg ? '' : ' pri'}" type="button" data-a="bbbg">${y.bbbg ? '✓ Đã nhận BBBG ' + esc(y.bbbg.slice(0, 5)) : 'Đã nhận BBBG'}</button>`);
          nut.push('<button class="btn sm" type="button" data-a="dnhd">In ĐNXHĐ</button>');
          nut.push(`<button class="btn sm${y.bbbg && !y.kt ? ' pri' : ''}" type="button" data-a="kt">${y.kt ? '✓ Đã gửi kế toán ' + esc(y.kt.slice(0, 5)) : 'Đã gửi kế toán'}</button>`);
        }
        if (ycCho(y) && !y.phieu.length && y.nguon === 'Sale') nut.push('<button class="btn sm" type="button" data-a="tra" style="color:var(--bad)">Trả về sale</button>');
      }
      if (ycCho(y) && !y.phieu.length && y.nguon !== 'Sale') nut.push('<button class="btn sm" type="button" data-a="sua">Sửa</button><button class="btn sm" type="button" data-a="huy" style="color:var(--bad)">Hủy</button>');
      if (['Trả về sale', 'Hủy'].includes(y.tt) || (y.tt === 'Đã đặt hàng' && !y.phieu.length)) nut.push('<button class="btn sm" type="button" data-a="mo">Mở lại</button>');
      return `<div class="card flat" data-yc="${esc(y.id)}" style="padding:12px;display:flex;flex-direction:column;gap:8px">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap"><div style="min-width:0">
          <b>${esc(laMkt(y) ? y.ct : y.kh)}</b><span class="small muted" style="display:block">${laMkt(y) ? 'Marketing' + (y.sale && y.sale !== 'Marketing' ? ' · ' + esc(y.sale.replace(/^Marketing\s*·\s*/, '')) : '') : esc(y.lx) + (y.sk ? ' · <span class="mono">' + esc(y.sk) + '</span>' : '') + ' · ' + esc(y.sale)}</span></div>
          <div style="text-align:right"><span class="chip mute">${esc(y.nguon)}</span> <span class="chip ${YC_CHIP[y.tt] || 'mute'}">${esc(y.tt)}</span><span class="mono small muted" style="display:block">${esc(y.id)} · ${esc(y.ngay)}</span></div></div>
        <div class="small" style="display:flex;flex-direction:column;gap:4px">${mon}</div>
        ${[y.lap ? 'Ngày lắp: <b>' + esc(y.lap) + '</b>' : '', y.dat ? 'Đặt hàng: ' + esc(y.dat) : ''].filter(Boolean).map(t => `<div class="small">${t}</div>`).join('')}
        ${y.ghi ? `<div class="small"><span class="muted">Ghi chú:</span> ${esc(y.ghi)}</div>` : ''}
        ${y.tt === 'Trả về sale' && y.ly ? `<div class="small" style="color:var(--bad)">Lý do trả về: ${esc(y.ly)}</div>` : ''}
        ${y.phieu.length ? `<div class="small muted">Phiếu: ${y.phieu.map(p => `<a href="#" data-ph="${esc(p.id)}" class="mono">${esc(p.id)}</a>`).join(' · ')}</div>` : ''}
        <div style="display:flex;gap:6px;flex-wrap:wrap">${nut.join('')}</div></div>`; }).join('')
      : `<div class="empty">${YF === 'all' ? 'Chưa có yêu cầu nào.' : 'Không có yêu cầu nào ở mục này.'}</div>`;
  }
  $('#khYcTai').onclick = () => busy($('#khYcTai'), '', () => window.khoTaiLai());
  $('#khYcF').onclick = e => { const p = e.target.closest('.pill'); if (p) { YF = p.dataset.f; drawYc(); } };
  /* Giá trên đề xuất / tin nhắn là giá gồm VAT → giấy ĐNXHĐ cần giá chưa VAT */
  const chuaVat = g => g ? Math.round(g / (1 + thue() / 100)) : 0;
  function dongXuat(y, giaBan) {
    return y.mon.map(m => {
      const inf = maInfo(m.ma), co = inf && inf.ton != null && inf.ton >= m.sl;
      return { ma: m.ma, ten: m.ten, dvt: (inf || {}).dvt || '', sl: m.sl, gia: giaBan ? (m.gia ? chuaVat(m.gia) : (inf || {}).giaBan || 0) : 0, vat: thue(), tru: true, ngoai: !co,
        vt: inf && inf.cho && inf.cho.kho < m.sl ? CHO.map(c => c[0]).sort((a, b) => inf.cho[b] - inf.cho[a])[0] : 'kho' };
    });
  }
  $('#khYcList').onclick = async e => {
    const b = e.target.closest('button[data-a],a[data-ph]'); if (!b) return;
    if (b.dataset.ph) { e.preventDefault(); SUB = 'so'; soF = 'all'; $('#khSoQ').value = b.dataset.ph; return draw(); }
    const y = (K.yc || []).find(x => x.id === b.closest('[data-yc]').dataset.yc); if (!y) return;
    const a = b.dataset.a;
    if (a === 'dx') { if (/^file-xem-truoc/.test(y.dx)) return toast('Bản xem trước không có file thật.'); return window.open('https://drive.google.com/file/d/' + encodeURIComponent(y.dx) + '/view', '_blank', 'noopener'); }
    if (a === 'lap') {
      XL = 'sale'; moiXuat('sale');
      Object.assign(XU, { cc: y.id, kh: y.kh, sk: y.sk, lx: y.lx, sale: y.sale, ghi: y.ghi, ngay: iso(y.lap) && iso(y.lap) <= today() ? iso(y.lap) : today() });
      XU.dong = dongXuat(y, true);
      SUB = 'xuat'; draw(); toast('Đã điền theo yêu cầu · món "Mua ngoài" ghi luôn phiếu nhập NCC · kiểm tra rồi bấm Lưu'); return;
    }
    if (a === 'giao') {
      XL = 'mkt'; moiXuat('mkt');
      Object.assign(XU, { cc: y.id, nhan: y.sale || 'Marketing', ghi: y.ct });
      XU.dong = dongXuat(y, false).map(r => Object.assign(r, { ngoai: false, tru: !!r.ma }));
      SUB = 'xuat'; draw(); toast('Đã điền theo tờ trình · kiểm tra rồi bấm Lưu'); return;
    }
    if (a === 'nhap') {
      NH = { nguon: /P\.DV/.test(y.dat) ? 'vf' : 'ngoai', ngay: today(), cc: y.id, ncc: '', ghi: laMkt(y) ? y.ct : y.kh + ' · ' + y.lx, dong: y.mon.map(m => { const inf = maInfo(m.ma) || {}; return { ma: m.ma, ten: m.ten, dvt: inf.dvt || '', sl: m.sl, gia: inf.gia || 0, vt: 'kho' }; }) };
      SUB = 'nhap'; draw(); toast('Đã điền theo yêu cầu · sửa số thực nhận' + (NH.nguon === 'ngoai' ? ', nhà cung cấp' : '') + ' rồi bấm Lưu'); return;
    }
    if (a === 'dnhd') {
      const px = y.phieu.filter(p => p.loai === 'sale').pop(); if (!px) return toast('Chưa có phiếu xuất cho yêu cầu này.', 1);
      return moPhieu(px.id, b);
    }
    if (a === 'sua') return moYc(y);
    let fn = 'khoYcDoi', args = [];
    if (a === 'dat-ngoai') args = ['Đã đặt hàng', 'ngoai'];
    if (a === 'dat-pdv') args = ['Đã đặt hàng', 'pdv'];
    if (a === 'mo') args = ['Sale gửi', ''];
    if (a === 'huy') { if (!(await hoi('Hủy yêu cầu ' + y.id + '?', '', 'Hủy yêu cầu'))) return; args = ['Hủy', '']; }
    if (a === 'tra') { const ly = await hoi('Trả yêu cầu của ' + y.sale + ' (' + y.kh + ') về cho sale sửa?', 'Lý do (sale sẽ thấy)', 'Trả về'); if (ly == null) return; if (!ly) return toast('Vui lòng nhập lý do trả về.', 1); args = ['Trả về sale', ly]; }
    if (a === 'bbbg' || a === 'kt') { fn = 'khoYcDanh'; args = [a, !y[a]]; }
    busy(b, '', async () => { try { const d = await api(fn, y.id, ...args); nap(d); toast('Đã cập nhật'); draw(); } catch (err) { toast(err, 1); } });
  };

  /* Tạo / sửa yêu cầu: sale nhắn Zalo · Marketing gửi tờ trình đã ký */
  let YT = null;
  function moYc(y) {
    dmList();
    YT = y ? { id: y.id, nguon: laMkt(y) ? 'mkt' : 'zalo', vin: y.sk, kh: y.kh, lx: y.lx, sale: y.sale, ct: y.ct, lap: iso(y.lap), ghi: y.ghi, dx: null, dong: y.mon.map(m => ({ ma: m.ma, ten: m.ten, sl: m.sl, gia: m.gia, tang: m.tang })) }
      : { nguon: 'zalo', vin: '', kh: '', lx: '', sale: '', ct: '', lap: '', ghi: '', dx: null, dong: [{}] };
    $('#khYtZalo').value = ''; $('#khYtFileTen').textContent = '';
    $('#khYtSale').innerHTML = '<option value="">— Chọn sale —</option>' + (K.sales || []).map(t => `<option>${esc(t)}</option>`).join('');
    veYc(); openDlg('khYtDlg');
  }
  function veYc() {
    $('#khYtT').textContent = YT.id ? 'Sửa yêu cầu · ' + YT.id : 'Tạo yêu cầu';
    $$('#khYtNguon .pill').forEach(p => p.classList.toggle('on', p.dataset.n === YT.nguon));
    $('#khYtZaloBox').hidden = YT.nguon !== 'zalo'; $('#khYtXeBox').hidden = YT.nguon !== 'zalo'; $('#khYtMktBox').hidden = YT.nguon !== 'mkt';
    $('#khYtFileL').textContent = YT.nguon === 'mkt' ? 'Ảnh / PDF tờ trình đã ký' : 'Ảnh / PDF đề xuất bán hàng';
    [['Vin', 'vin'], ['Kh', 'kh'], ['Lx', 'lx'], ['Ct', 'ct'], ['Lap', 'lap'], ['Ghi', 'ghi'], ['Nhan', 'sale']].forEach(k => { $('#khYt' + k[0]).value = YT[k[1]] || ''; });
    if (YT.nguon === 'zalo') { if (YT.sale && !(K.sales || []).includes(YT.sale)) $('#khYtSale').insertAdjacentHTML('beforeend', `<option>${esc(YT.sale)}</option>`); $('#khYtSale').value = YT.sale || ''; }
    bangMon($('#khYtTbl'), YT, ['gia']);
  }
  $('#khYtNguon').onclick = e => { const p = e.target.closest('.pill'); if (!p) return; YT.nguon = p.dataset.n; if (YT.nguon === 'mkt' && !YT.sale) YT.sale = ''; veYc(); };
  [['Vin', 'vin'], ['Kh', 'kh'], ['Lx', 'lx'], ['Ct', 'ct'], ['Lap', 'lap'], ['Ghi', 'ghi'], ['Nhan', 'sale'], ['Sale', 'sale']].forEach(k => $('#khYt' + k[0]).addEventListener('input', () => { YT[k[1]] = $('#khYt' + k[0]).value; }));
  $('#khYtSale').addEventListener('change', () => { YT.sale = $('#khYtSale').value; });
  $('#khYtThem').onclick = () => { YT.dong.push({}); veYc(); };
  $('#khYtTao').onclick = () => moYc(null);
  /** Đọc tin nhắn Zalo mẫu "LẮP ĐẶT PHỤ KIỆN": NV đề nghị, Khách hàng, Loại xe, Số khung, Thời gian lắp đặt, Danh sách phụ kiện (Tên: giá (Tặng)) */
  function docZalo(t) {
    const L = String(t || '').split(/\r?\n/).map(x => x.trim()), lay = re => { const l = L.find(x => re.test(norm(x))); return l ? l.slice(l.indexOf(':') + 1).trim() : ''; };
    const o = { sale: lay(/^nv de nghi|^nhan vien/), kh: lay(/^khach hang/), lx: lay(/^loai xe/), vin: lay(/^so khung/).replace(/\s+/g, '').toUpperCase(), lap: (mm => mm ? mm[3] + '-' + mm[2].padStart(2, '0') + '-' + mm[1].padStart(2, '0') : '')(lay(/^thoi gian lap|^ngay lap/).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)), ghi: lay(/^ghi chu/) };
    const i = L.findIndex(x => /^danh sach/.test(norm(x))), dong = [];
    if (i >= 0) for (let j = i + 1; j < L.length; j++) {
      const x = L[j]; if (!x) continue; if (/^ghi chu/.test(norm(x))) break;
      const m = x.replace(/^[-•*+\d.)\s]+/, '').match(/^(.*?)(?::\s*([\d.,]+)\s*(?:đ|d|vnd)?)?\s*(\((.*?)\))?\s*$/i); if (!m || !m[1]) continue;
      const dm = K.dm.concat(K.ton).find(d => norm(d.ten) === norm(m[1]));
      dong.push({ ma: dm ? dm.ma : '', ten: m[1].trim(), sl: 1, gia: m[2] ? nb(m[2]) : 0, tang: !m[4] || /tang/.test(norm(m[4])) });
    }
    return Object.assign(o, { dong });
  }
  $('#khYtZalo').addEventListener('input', () => {
    const o = docZalo($('#khYtZalo').value);
    ['sale', 'kh', 'lx', 'vin', 'lap', 'ghi'].forEach(k => { if (o[k]) YT[k] = o[k]; });
    if (o.sale) { const s = (K.sales || []).find(x => norm(x) === norm(o.sale)); YT.sale = s || o.sale; }
    if (o.dong.length) YT.dong = o.dong;
    veYc();
  });
  $('#khYtFileBtn').onclick = () => $('#khYtFile').click();
  $('#khYtFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      if (/pdf/i.test(f.type)) { if (f.size > 8 * 1024 * 1024) return toast('File PDF quá lớn (tối đa 8 MB).', 1); YT.dx = { b64: await fileToBase64(f), type: 'application/pdf' }; }
      else YT.dx = { b64: await shrinkImage(f, 2000, 0.85), type: 'image/jpeg' };
      $('#khYtFileTen').textContent = 'Đã chọn: ' + f.name;
    } catch (err) { toast(err, 1); }
  };
  $('#khYtLuu').onclick = () => busy($('#khYtLuu'), 'Đang lưu', async () => {
    try {
      const d = await api('khoYcTao', { nguon: YT.nguon, vin: YT.vin, kh: YT.kh, lx: YT.lx, sale: YT.sale, ct: YT.ct, lap: vn(YT.lap), ghi: YT.ghi, mon: dongCo(YT), deXuat: YT.dx }, YT.id || null);
      nap(d); closeDlg('khYtDlg'); YF = 'cho'; toast((YT.id ? 'Đã sửa · ' : 'Đã tạo · ') + d.id); draw();
    } catch (e) { toast(e, 1); }
  });

  /* ---------- 3 · Xuất kho ---------- */
  let XU = null, XEQ = 0, XE = [], IN = { cccd: '', dc: '', dd: '', mau: 'bbbg' };
  function moiXuat(loai) { XU = { loai, ngay: today(), cc: '', ncc: '', kh: '', sk: '', lx: '', sale: '', nhan: '', ghi: '', dong: [{}] }; IN = { cccd: '', dc: '', dd: '', mau: 'bbbg' }; }
  function drawXuat() {
    dmList();
    if (!XU || XU.loai !== XL) moiXuat(XL);
    $$('#khXl .pill').forEach(p => p.classList.toggle('on', p.dataset.l === XL));
    $('#khXeBox').hidden = XL !== 'sale'; $('#khMktBox').hidden = XL !== 'mkt'; $('#khNbBox').hidden = XL !== 'noibo';
    $('#khInBox').hidden = XL !== 'sale'; $('#khXuA4').hidden = XL !== 'sale';
    $('#khXuCcL').textContent = XL === 'sale' ? 'Căn cứ (đề xuất bán hàng, không bắt buộc)' : XL === 'noibo' ? 'Căn cứ (giấy xuất kho)' : 'Căn cứ / chương trình';
    $('#khXuNgay').value = XU.ngay; $('#khXuCc').value = XU.cc; $('#khXuGhi').value = XU.ghi; $('#khXuNhan').value = XU.nhan;
    $('#khXuKh').value = XU.kh; $('#khXuSk').value = XU.sk; $('#khXuLx').value = XU.lx; $('#khXuSale').value = XU.sale;
    $('#khInCccd').value = IN.cccd; $('#khInDc').value = IN.dc; $('#khInDd').value = IN.dd;
    if (XL === 'noibo') $('#khNbCho').innerHTML = K.cho.xk.length ? K.cho.xk.map(p => `<button class="tt-xe" type="button" data-xk="${esc(p.id)}"><b>${esc(p.so ? 'Số ' + p.so : p.id)} · ${esc(p.ngay || 'chưa có ngày')} <span class="chip ${p.tt === 'Đã duyệt' ? 'ok' : 'mute'}">${esc(p.tt)}</span></b><span class="small muted">${p.dong.map(x => esc(x.ten || x.ma) + ' × ' + fm(x.sl)).join(' · ')}</span></button>`).join('')
      : '<span class="small muted">Không có giấy xuất kho nào chưa trừ kho.</span>';
    bangMon($('#khXuTbl'), XU, XL === 'sale' ? ['gia', 'vat', 'vt', 'tru', 'ngoai'] : XL === 'mkt' ? ['vt', 'tru', 'ngoai'] : ['vt', 'tru'], () => { if (!XU.ncc) XU.ncc = nccTuMa(XU.dong.filter(r => r.ngoai)); $('#khXuNccBox').hidden = !XU.dong.some(r => r.ngoai); $('#khXuNcc').value = XU.ncc || ''; a4Xuat(); });
  }
  $('#khXl').onclick = e => { const p = e.target.closest('.pill'); if (!p) return; XL = p.dataset.l; drawXuat(); };
  [['Ngay', 'ngay'], ['Cc', 'cc'], ['Ncc', 'ncc'], ['Ghi', 'ghi'], ['Nhan', 'nhan'], ['Kh', 'kh'], ['Sk', 'sk'], ['Lx', 'lx'], ['Sale', 'sale']].forEach(k => $('#khXu' + k[0]).addEventListener('input', () => { XU[k[1]] = $('#khXu' + k[0]).value; a4Xuat(); }));
  [['Cccd', 'cccd'], ['Dc', 'dc'], ['Dd', 'dd']].forEach(k => $('#khIn' + k[0]).addEventListener('input', () => { IN[k[1]] = $('#khIn' + k[0]).value; a4Xuat(); }));
  $('#khInMau').onclick = e => { const p = e.target.closest('.pill'); if (!p) return; IN.mau = p.dataset.m; a4Xuat(); };
  $('#khNbCho').onclick = e => {
    const b = e.target.closest('[data-xk]'); if (!b) return;
    const p = K.cho.xk.find(x => x.id === b.dataset.xk); if (!p) return;
    XU.cc = p.id; XU.ghi = p.vv.replace(/^Căn cứ vào\s*/i, '').slice(0, 300);
    XU.dong = p.dong.map(x => { const inf = maInfo(x.ma); return { ma: x.ma, ten: x.ten, dvt: x.dvt || (inf || {}).dvt || '', sl: x.sl, tru: !!(inf && inf.ton != null), vt: inf && inf.cho && inf.cho.kho < x.sl ? CHO.map(c => c[0]).sort((a, b) => inf.cho[b] - inf.cho[a])[0] : 'kho' }; });
    if (!XU.dong.length) XU.dong.push({});
    drawXuat(); toast('Đã chép từ giấy xuất kho · kiểm tra rồi bấm Lưu');
  };
  $('#khXeQ').addEventListener('input', () => {
    clearTimeout(XEQ);
    const q = $('#khXeQ').value.trim();
    if (q.length < 3) { $('#khXeKq').innerHTML = ''; return; }
    XEQ = setTimeout(async () => {
      try {
        XE = await api('khoTimXe', q);
        if ($('#khXeQ').value.trim() !== q) return;
        $('#khXeKq').innerHTML = XE.length ? XE.map((x, i) => `<button class="tt-xe" type="button" data-i="${i}"><b>${esc(x.kh || '—')}</b><span class="small muted">${esc([x.lx, x.mau].filter(Boolean).join(' '))} · <span class="mono">${esc(x.sk)}</span>${x.sale ? ' · ' + esc(x.sale) : ''}</span></button>`).join('')
          : '<span class="small muted">Không tìm thấy xe. Gõ tay ở các ô dưới.</span>';
      } catch (e) { toast(e, 1); }
    }, 300);
  });
  $('#khXeKq').onclick = e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const x = XE[+b.dataset.i];
    Object.assign(XU, { kh: x.kh, sk: x.sk, lx: x.lx, sale: x.sale });
    IN.dd = IN.dd || x.sale;
    $('#khXeQ').value = ''; $('#khXeKq').innerHTML = ''; drawXuat();
  };
  function payloadXuat(choAm) {
    return { loai: XU.loai, ngay: vn(XU.ngay), cc: XU.cc, ncc: XU.dong.some(r => r.ngoai) ? XU.ncc : '', kh: XU.kh, sk: XU.sk, lx: XU.lx, sale: XU.sale, nhan: XU.nhan, ghi: XU.ghi, dong: dongCo(XU), choAm: !!choAm };
  }
  async function luuXuat(choAm) {
    try { return await api('khoLuu', payloadXuat(choAm)); }
    catch (e) {
      const m = String(e).match(/^THIEU:(.*)$/);
      if (m && await hoi(m[1] + ' Vẫn lưu? Sổ app sẽ âm, đến kỳ kiểm sẽ điều chỉnh.', '', 'Vẫn lưu')) return luuXuat(true);
      if (m) return null;
      throw e;
    }
  }
  $('#khXuLuu').onclick = () => busy($('#khXuLuu'), 'Đang lưu', async () => {
    try {
      const d = await luuXuat(false); if (!d) return;
      nap(d); XU.id = d.id; toast('Đã lưu, đã trừ kho · ' + d.id + (d.nk ? ' · món mua ngoài đã ghi nhập ' + d.nk : '') + (XL === 'sale' ? ' · bấm In để in giấy' : ''));
      if (XL === 'sale') { a4Xuat(); $('#khXuDaLuu').textContent = 'Đã lưu ' + d.id + ' · in xong bấm "Phiếu mới"'; }
      else { moiXuat(XL); drawXuat(); }
    } catch (e) { toast(e, 1); }
  });
  $('#khXuMoi').onclick = () => { moiXuat(XL); $('#khXuDaLuu').textContent = ''; drawXuat(); };
  $('#khXuIn').onclick = () => inA4(a4Xuat(true), IN.mau === 'bbbg' ? 'Biên bản bàn giao' : 'Giấy đề nghị xuất hóa đơn');

  /* ---------- Giấy A4 (in) ---------- */
  const S = {
    td: 'border:1px solid #000;padding:3pt 4pt;font-size:12pt;vertical-align:middle',
    th: 'border:1px solid #000;padding:3pt 4pt;font-size:11.5pt;text-align:center;font-weight:bold;vertical-align:middle',
    hd: 'text-align:center;vertical-align:top;font-size:12pt;line-height:1.3;padding:0',
    p: 'margin:3pt 0;line-height:1.4;font-size:13pt'
  };
  const LINE = '<div style="text-align:center;line-height:.6;font-size:12pt;margin:2pt 0 0">—————</div>';
  const dau = () => `<table style="width:100%;border-collapse:collapse"><tr><td style="${S.hd};width:46%;font-size:11.5pt">TỔNG CÔNG TY<br><span style="white-space:nowrap">CƠ KHÍ GIAO THÔNG VẬN TẢI SÀI GÒN</span><br>TNHH MỘT THÀNH VIÊN<br>(SAMCO)<br><b style="white-space:nowrap">NHÀ MÁY Ô TÔ THƯƠNG MẠI SAMCO</b><br><b>(SAMCO BÌNH TÂN)</b>${LINE}</td>
    <td style="${S.hd}"><b style="white-space:nowrap">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><b>Độc lập - Tự do - Hạnh phúc</b>${LINE}</td></tr></table>`;
  const ngayIn = v => { const d = v ? v.split('-') : null; return d ? `ngày ${+d[2]} tháng ${+d[1]} năm ${d[0]}` : `ngày&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;tháng&nbsp;&nbsp;&nbsp;&nbsp;năm ${new Date().getFullYear()}`; };
  const ky = list => `<table style="width:100%;border-collapse:collapse;margin-top:8pt"><tr>${list.map(k => `<td style="text-align:center;vertical-align:top;font-weight:bold;font-size:12pt;padding:0 2pt">${esc(k[0])}</td>`).join('')}</tr>
    <tr>${list.map(() => '<td style="height:70pt"></td>').join('')}</tr><tr>${list.map(k => `<td style="text-align:center;font-weight:bold;font-size:12pt">${esc(k[1] || '')}</td>`).join('')}</tr></table>`;
  const thanhTien = r => Math.round((r.sl || 0) * (r.gia || 0) * (1 + (r.vat || 0) / 100));
  const daiDien = s => s ? String(s).trim().split(/\s+/).slice(-1)[0] : '';

  /** Biên bản bàn giao (sale với khách) · mẫu "BBBG phụ kiện của sale với khách" */
  function htmlBbbg(P, I) {
    const ds = P.dong.filter(r => (r.ma || r.ten) && r.sl);
    let h = dau() + `<p style="text-align:center;font-size:15pt;font-weight:bold;margin:14pt 0 8pt">BIÊN BẢN BÀN GIAO</p>`;
    h += `<p style="${S.p}">Chúng tôi gồm các bên:</p><p style="${S.p}"><b>BÊN GIAO: VINFAST SAMCO BÌNH TÂN</b></p>`;
    h += `<table style="width:100%;border-collapse:collapse;font-size:13pt"><tr><td style="padding:1pt 0;width:60%">Đại diện:&nbsp;&nbsp;&nbsp;${esc(I.dd || daiDien(P.sale))}</td><td style="padding:1pt 0">Chức vụ:&nbsp;&nbsp;&nbsp;Nhân viên bán hàng</td></tr></table>`;
    h += `<p style="${S.p}">Địa chỉ:&nbsp;&nbsp;&nbsp;${esc(K.giay.diaChi)}</p><p style="${S.p}"><b>"BÊN NHẬN"</b></p>`;
    h += `<p style="${S.p}">Khách hàng: <b>${esc(String(P.kh || '').toUpperCase())}</b></p><p style="${S.p}">Đại diện:</p>`;
    h += `<p style="${S.p}">CCCD số: ${esc(I.cccd)}</p><p style="${S.p}">Địa Chỉ:&nbsp;&nbsp;${esc(I.dc)}</p>`;
    h += `<p style="${S.p}">LOẠI XE: ${esc(P.lx)}</p><p style="${S.p}">Số khung: ${esc(P.sk)}</p>`;
    h += `<p style="${S.p};padding-left:40pt">Ngày giao: ...../........./${new Date().getFullYear()}</p>`;
    h += `<p style="${S.p};padding-left:40pt"><b>1. Danh mục kiểm tra chi tiết</b></p>`;
    h += `<table style="width:100%;border-collapse:collapse;margin:4pt 0"><tr><th style="${S.th};width:44pt">STT</th><th style="${S.th}">DANH MỤC SẢN PHẨM BẢO HIỂM, QUÀ TẶNG</th><th style="${S.th};width:120pt">Xác nhận đánh dấu ✓</th></tr>
      <tr><td style="${S.td};text-align:center">1</td><td style="${S.td}">BẢO HIỂM XE</td><td style="${S.td}"></td></tr><tr><td style="${S.td};text-align:center">2</td><td style="${S.td}">BẢO HIỂM TNDS</td><td style="${S.td}"></td></tr></table>`;
    h += `<table style="width:100%;border-collapse:collapse;margin:8pt 0 4pt"><tr><th style="${S.th};width:44pt">STT</th><th style="${S.th}">DANH MỤC SẢN PHẨM PHỤ KIỆN, QUÀ TẶNG</th><th style="${S.th};width:56pt">ĐVT</th><th style="${S.th};width:70pt">SỐ LƯỢNG</th><th style="${S.th};width:90pt">Ghi chú</th></tr>` +
      (ds.length ? ds.map((r, i) => `<tr><td style="${S.td};text-align:center">${i + 1}</td><td style="${S.td}">${esc(r.ten || r.ma)}</td><td style="${S.td};text-align:center">${esc(r.dvt)}</td><td style="${S.td};text-align:center">${fm(r.sl)}</td><td style="${S.td}">${esc(r.ghi || '')}</td></tr>`).join('')
        : `<tr><td colspan="5" style="${S.td}">&nbsp;</td></tr>`) + '</table>';
    h += `<p style="${S.p};padding-left:40pt"><b>2. Xác nhận</b></p><p style="${S.p};padding-left:40pt">Các bên đã cùng tiến hành kiểm tra và xác nhận hàng hóa bàn giao đầy đủ trong tình trạng hoạt động tốt.<br>Khách hàng xác nhận đã đọc và hiểu toàn bộ các thông tin trên.</p>`;
    h += ky([['BÊN GIAO', ''], ['BÊN NHẬN', String(P.kh || '').toUpperCase()]]);
    return h;
  }
  /** Giấy đề nghị xuất hóa đơn (Giang gửi kế toán) · mẫu "đề nghị xuất hóa đơn" */
  function htmlDnhd(P, I) {
    const ds = P.dong.filter(r => (r.ma || r.ten) && r.sl);
    const G = ds.reduce((t, r) => t + thanhTien(r), 0);
    let h = dau() + `<p style="text-align:center;font-size:15pt;font-weight:bold;margin:14pt 0 8pt">GIẤY ĐỀ NGHỊ XUẤT HÓA ĐƠN</p>`;
    h += `<p style="${S.p}">Căn cứ vào Biên bản bàn giao:</p>`;
    h += `<p style="${S.p}">Họ và tên người đề nghị: ${esc(K.giay.nguoi)}</p><p style="${S.p}">Bộ phận: ${esc(K.giay.bpHd)}</p>`;
    h += `<p style="${S.p}">Đề nghị xuất hóa đơn với thông tin như sau:</p>`;
    h += `<p style="${S.p}">Khách hàng: <b>${esc(String(P.kh || '').toUpperCase())}</b></p><p style="${S.p}">CCCD số: ${esc(I.cccd)}</p><p style="${S.p}">Địa Chỉ:&nbsp;&nbsp;&nbsp;&nbsp;${esc(I.dc)}</p>`;
    h += `<p style="${S.p}">Loại xe:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${esc(P.lx)}</p><p style="${S.p}">Số khung: ${esc(P.sk)}</p>`;
    h += `<p style="${S.p}">Xuất hóa đơn cho khách hàng trên với các phụ kiện được lắp đặt theo bảng sau:</p>`;
    h += `<table style="width:100%;border-collapse:collapse;margin:4pt 0"><tr>${['STT', 'Mã SP', 'Danh mục sản phẩm, phụ kiện, quà tặng', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thuế suất', 'Thành tiền (gồm VAT)'].map(x => `<th style="${S.th}">${x}</th>`).join('')}</tr>` +
      (ds.length ? ds.map((r, i) => `<tr><td style="${S.td};text-align:center">${i + 1}</td><td style="${S.td}">${esc(r.ma)}</td><td style="${S.td}">${esc(r.ten)}</td><td style="${S.td};text-align:center">${esc(r.dvt)}</td><td style="${S.td};text-align:center">${fm(r.sl)}</td><td style="${S.td};text-align:right;white-space:nowrap">${fm(r.gia)}</td><td style="${S.td};text-align:center">${String(r.vat || 0).replace('.', ',')}%</td><td style="${S.td};text-align:right;white-space:nowrap">${fm(thanhTien(r))}</td></tr>`).join('')
        : `<tr><td colspan="8" style="${S.td}">&nbsp;</td></tr>`) +
      `<tr><td style="${S.td}"></td><td colspan="6" style="${S.td};font-weight:bold">Tổng giá trị hóa đơn (đã bao gồm VAT)</td><td style="${S.td};text-align:right;font-weight:bold;white-space:nowrap">${fm(G)}</td></tr></table>`;
    h += `<p style="${S.p}">Bằng chữ: ${esc(bangChu(G))}./.</p><p style="${S.p}">Phương thức thanh toán: Quà tặng</p><p style="${S.p}">Đính kèm: Biên bản bàn giao</p>`;
    h += `<p style="text-align:right;font-style:italic;font-size:13pt;margin:10pt 0 0">TP.HCM, ${ngayIn('')}</p>`;
    h += ky([['DUYỆT', ''], ['TP. KẾ TOÁN', K.giay.kyKt], ['TP. BÁN HÀNG', K.giay.kyTp], ['NV ĐỀ NGHỊ', String(K.giay.nguoi).toUpperCase()]]);
    return { html: h, tong: G };
  }
  /** Phiếu đề xuất mua hàng hóa (cuối tháng làm thanh toán, ghi ngày đặt hàng) */
  function htmlMua(P) {
    const ds = P.dong.filter(r => (r.ma || r.ten) && r.sl);
    const G = ds.reduce((t, r) => t + Math.round((r.sl || 0) * (r.gia || 0)), 0);
    let h = dau() + `<p style="text-align:center;font-size:15pt;font-weight:bold;margin:16pt 0 10pt">PHIẾU ĐỀ XUẤT MUA HÀNG HÓA</p>`;
    h += `<p style="${S.p}">Họ và tên người đề xuất: ${esc(K.giay.nguoi)}</p><p style="${S.p}">Ban/Phòng/Đơn vị: ${esc(K.giay.bpMua)}</p><p style="${S.p}">Căn cứ nhu cầu: ${esc(P.ghi || K.giay.ccMua)}</p><p style="${S.p}">Đề xuất các loại hàng hoá sau:</p>`;
    h += `<table style="width:100%;border-collapse:collapse;margin:4pt 0"><tr>${['STT', 'MÃ PK', 'TÊN HÀNG HÓA', 'ĐVT', 'SỐ LƯỢNG', 'ĐƠN GIÁ', 'THÀNH TIỀN', 'GHI CHÚ'].map(x => `<th style="${S.th}">${x}</th>`).join('')}</tr>` +
      (ds.length ? ds.map((r, i) => `<tr><td style="${S.td};text-align:center">${i + 1}</td><td style="${S.td};text-align:center">${esc(r.ma)}</td><td style="${S.td}">${esc(r.ten)}</td><td style="${S.td};text-align:center">${esc(r.dvt)}</td><td style="${S.td};text-align:center">${fm(r.sl)}</td><td style="${S.td};text-align:right;white-space:nowrap">${fm(r.gia)}</td><td style="${S.td};text-align:right;white-space:nowrap">${fm(Math.round(r.sl * r.gia))}</td><td style="${S.td}">${esc(r.ghi || '')}</td></tr>`).join('')
        : `<tr><td colspan="8" style="${S.td}">&nbsp;</td></tr>`) +
      `<tr><td colspan="6" style="${S.td};text-align:center;font-weight:bold">TỔNG CỘNG (CHƯA VAT)</td><td style="${S.td};text-align:right;font-weight:bold;white-space:nowrap">${fm(G)}</td><td style="${S.td}"></td></tr></table>`;
    h += `<p style="text-align:right;font-style:italic;font-size:13pt;margin:12pt 0 0">TP.HCM, ${ngayIn(P.ngay)}</p>`;
    h += ky([['Phụ Trách Bộ Phận', K.giay.kyTp], ['Người đề nghị', K.giay.nguoi]]).replace(/font-weight:bold;font-size:12pt;padding/g, 'font-size:12.5pt;padding');
    return { html: h, tong: G };
  }
  function a4Xuat(chiLay) {
    if (!XU || XU.loai !== 'sale') return '';
    $$('#khInMau .pill').forEach(p => p.classList.toggle('on', p.dataset.m === IN.mau));
    const h = IN.mau === 'bbbg' ? htmlBbbg(XU, IN) : htmlDnhd(XU, IN).html;
    if (chiLay) return h;
    $('#khXuA4').querySelector('.a4').innerHTML = h; fit($('#khXuA4'));
    const ds = dongCo(XU), W = [];
    if (!XU.kh) W.push('Chưa chọn xe / khách hàng.');
    if (!IN.cccd || !IN.dc) W.push('CCCD, địa chỉ khách chỉ dùng để in, không lưu. In lại sau này phải nhập lại.');
    ds.forEach(r => { if (!r.gia && IN.mau === 'dnhd') W.push(`${r.ma || r.ten}: chưa có đơn giá.`); });
    $('#khXuWarn').innerHTML = W.map(w => `<div class="small" style="color:var(--warn)">⚠ ${esc(w)}</div>`).join('');
    $('#khXuTong').textContent = ds.length ? 'Tổng (gồm VAT): ' + fm(ds.reduce((t, r) => t + thanhTien(r), 0)) + ' đ' : '';
    return h;
  }
  function fit(wrap) { const a = wrap.querySelector('.a4'), w = wrap.clientWidth - 24; a.style.zoom = w > 0 ? Math.min(1, w / 794) : 1; }
  window.addEventListener('resize', () => { if (!K || $('#vKho').hidden) return; $$('#vKho .a4wrap').forEach(w => { if (!w.hidden && w.offsetParent) fit(w); }); });
  function inA4(html, ten) {
    let w = null; try { w = window.open('', '_blank'); } catch (e) {}
    if (!w) { KQ = html; $('#khKqA4').innerHTML = html; $('#khKqT').textContent = ten; openDlg('khKqDlg'); return toast('Trình duyệt chặn cửa sổ in · đang hiện bản xem', 1); }
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(ten) + '</title><style>@page{size:A4;margin:15mm 15mm 15mm 20mm}body{margin:0;font-family:"Times New Roman",Times,serif;font-size:13pt;color:#000}</style></head><body>' + html + '</body></html>');
    w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
  }

  /* ---------- 4 · Phiếu đề xuất mua hàng ---------- */
  let MU = null;
  function moiMua() { MU = { ngay: today(), ghi: '', cc: '', ncc: '', nguon: 'ngoai', dong: [{}] }; }
  /** Phiếu nhập PK ngoài chưa gom vào phiếu đề xuất mua nào */
  const ngoaiChua = () => K.phieu.filter(p => p.loai === 'nhap' && p.tt !== 'Hủy' && p.nguon === 'PK ngoài' && !(K.daDx || {})[p.id]);
  function veGom() {
    const ds = ngoaiChua(), th = {};
    ds.forEach(p => { const k = p.ngay.slice(3); (th[k] = th[k] || []).push(p); });
    $('#khMuGom').innerHTML = ds.length ? Object.keys(th).map(k => `<div style="display:flex;flex-direction:column;gap:4px"><b class="small">Tháng ${esc(k)} · ${th[k].length} lần nhập</b>` +
      th[k].map(p => `<label class="small" style="display:flex;gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" data-gom="${esc(p.id)}" data-ncc="${esc(p.ncc)}" checked> <span><b class="mono">${esc(p.id)}</b> · ${esc(p.ngay)} · ${esc(p.ncc || '—')}${p.cc ? ' · ' + esc(p.cc) : ''}<span class="sub2" style="display:block">${esc(p.tom)} · ${fm(p.tong)} đ</span></span></label>`).join('') + '</div>').join('') +
      '<button class="btn sm pri" type="button" id="khMuGomBtn" style="align-self:flex-start">Gom các phiếu đã chọn vào phiếu đề xuất</button>'
      : '<span class="small muted">Không có lần nhập PK ngoài nào chưa làm phiếu đề xuất.</span>';
  }
  function drawMua() {
    dmList();
    if (!MU) moiMua();
    $('#khMuNgay').value = MU.ngay; $('#khMuGhi').value = MU.ghi;
    veGom();
    $('#khMuCc').textContent = MU.cc ? 'Gom từ phiếu nhập: ' + MU.cc + (MU.ncc ? ' · NCC: ' + MU.ncc : '') : '';
    $('#khMuTu').innerHTML = '<option value="">— Chép hàng từ phiếu đặt hàng P.DV / phiếu nhập —</option>' +
      K.cho.dv.map(p => `<option value="dv:${esc(p.id)}">P.DV ${esc(p.id)} · ${esc(p.ngay)} · ${esc(p.vv)}</option>`).join('') +
      K.phieu.filter(p => p.loai === 'nhap' && p.tt !== 'Hủy').slice(0, 30).map(p => `<option value="nk:${esc(p.id)}">Nhập ${esc(p.id)} · ${esc(p.ngay)} · ${esc(p.nguon)}${p.ncc ? ' · ' + esc(p.ncc) : ''}</option>`).join('');
    bangMon($('#khMuTbl'), MU, ['gia', 'ghi'], a4Mua);
  }
  function a4Mua() { const r = htmlMua(MU); $('#khMuA4').querySelector('.a4').innerHTML = r.html; fit($('#khMuA4')); $('#khMuTong').textContent = 'Tổng (chưa VAT): ' + fm(r.tong) + ' đ'; }
  $('#khMuNgay').addEventListener('input', () => { MU.ngay = $('#khMuNgay').value; a4Mua(); });
  $('#khMuGhi').addEventListener('input', () => { MU.ghi = $('#khMuGhi').value; a4Mua(); });
  $('#khMuGom').addEventListener('click', e => {
    if (!e.target.closest('#khMuGomBtn')) return;
    const chon = $$('#khMuGom [data-gom]:checked'); if (!chon.length) return toast('Vui lòng chọn phiếu nhập.', 1);
    const nccs = [...new Set(chon.map(c => c.dataset.ncc).filter(Boolean))];
    busy($('#khMuGomBtn'), 'Đang gom', async () => {
      if (nccs.length > 1 && !(await hoi('Các phiếu đã chọn thuộc ' + nccs.length + ' nhà cung cấp (' + nccs.join(', ') + '). Thường mỗi NCC 1 phiếu đề xuất. Vẫn gom chung?', '', 'Gom chung'))) return;
      try {
        const ids = chon.map(c => c.dataset.gom), gop = {}, ngay = [];
        for (const id of ids) {
          const p = await api('khoGet', id); ngay.push(iso(p.ngay));
          p.dong.forEach(x => { const k = (x.ma || x.ten) + '|' + x.gia; if (gop[k]) gop[k].sl += x.sl; else gop[k] = { ma: x.ma, ten: x.ten, dvt: x.dvt, sl: x.sl, gia: x.gia, ghi: '' }; });
        }
        MU.cc = ids.join(', '); MU.ncc = nccs.join(', '); MU.nguon = 'ngoai';
        MU.ngay = ngay.sort()[0] || MU.ngay; MU.dong = Object.values(gop);
        drawMua(); toast('Đã gom ' + ids.length + ' phiếu nhập · ngày phiếu = ngày nhập sớm nhất, sửa được');
      } catch (x) { toast(x, 1); }
    });
  });
  $('#khMuTu').onchange = async () => {
    const v = $('#khMuTu').value; if (!v) return;
    try {
      if (v.startsWith('dv:')) {
        const p = K.cho.dv.find(x => x.id === v.slice(3));
        MU.cc = ''; MU.nguon = 'vf'; MU.ngay = iso(p.ngay) || MU.ngay; MU.dong = p.dong.map(x => ({ ma: x.ma, ten: x.ten, dvt: x.dvt || (maInfo(x.ma) || {}).dvt || '', sl: x.sl, gia: x.gia }));
      } else {
        const p = await api('khoGet', v.slice(3));
        MU.cc = p.nguon === 'PK ngoài' && !(K.daDx || {})[p.id] ? p.id : ''; MU.ncc = p.ncc; MU.nguon = p.nguon === 'PK ngoài' ? 'ngoai' : 'vf';
        MU.dong = p.dong.map(x => ({ ma: x.ma, ten: x.ten, dvt: x.dvt, sl: x.sl, gia: x.gia }));
      }
      if (!MU.dong.length) MU.dong.push({});
      drawMua(); toast('Đã chép hàng · ngày phiếu lấy theo ngày đặt hàng, sửa được');
    } catch (e) { toast(e, 1); }
  };
  $('#khMuLuu').onclick = () => busy($('#khMuLuu'), 'Đang lưu', async () => {
    try { const d = await api('khoLuu', { loai: 'demua', nguon: MU.nguon, ncc: MU.ncc, cc: MU.cc, ngay: vn(MU.ngay), ghi: MU.ghi, dong: dongCo(MU) }); nap(d); toast('Đã lưu vào lịch sử · ' + d.id + (MU.cc ? ' · các phiếu nhập đã gom sẽ không hiện lại' : '')); moiMua(); drawMua(); } catch (e) { toast(e, 1); }
  });
  $('#khMuIn').onclick = () => inA4(htmlMua(MU).html, 'Phiếu đề xuất mua hàng hóa');
  $('#khMuMoi').onclick = () => { moiMua(); drawMua(); };

  /* ---------- 5 · Kiểm kho ---------- */
  const QK = 'kho_dem_cho'; // số đếm chưa gửi được (mất mạng) · lưu trên máy này
  let QT = 0, guiDang = false;
  function drawKiem() {
    const dang = K.dot.find(d => d.tt === 'Đang kiểm');
    $('#khKiMo').hidden = !!dang; $('#khKiDang').hidden = !dang;
    $('#khKiCu').innerHTML = K.dot.filter(d => d.tt !== 'Đang kiểm').map(d => `<tr data-dot="${esc(d.id)}" style="cursor:pointer"><td><b>${esc(d.ky)}</b><span class="sub2 mono">${esc(d.id)}</span></td><td>${esc(d.ngay)}</td><td>${esc(d.cung)}</td>
      <td class="mono" style="text-align:right">${d.dem}/${d.ma}</td><td class="mono" style="text-align:right">${d.lech}</td><td class="mono" style="text-align:right">${d.lechB}</td><td><span class="chip ${d.tt === 'Đã chốt' ? 'ok' : 'bad'}">${esc(d.tt)}</span></td></tr>`).join('')
      || '<tr><td colspan="7"><div class="empty small">Chưa có đợt kiểm nào.</div></td></tr>';
    if (!dang) {
      const m = new Date().getMonth() + 1;
      $('#khKiKy').placeholder = 'Tháng ' + String(m).padStart(2, '0') + '/' + new Date().getFullYear();
      if (!$('#khKiNgay').value) $('#khKiNgay').value = today();
      return;
    }
    if (!DOT || DOT.id !== dang.id) { DOT = null; $('#khKiList').innerHTML = '<div class="loading"><span class="spin"></span>Đang tải danh sách…</div>'; taiDot(dang.id); return; }
    veDot();
  }
  async function taiDot(id) {
    try { DOT = await api('khoDot', id); apHangCho(); veDot(); guiSo(); } catch (e) { $('#khKiList').innerHTML = `<div class="empty">${esc(e)}</div>`; }
  }
  function hangCho() { const q = store.get(QK); return q && DOT && q.dot === DOT.id ? q.items || {} : {}; }
  function apHangCho() { const q = hangCho(); Object.keys(q).forEach(m => { let r = DOT.ct.find(x => x.ma === m); if (!r) { r = { ma: m, ten: q[m].ten || '', dvt: q[m].dvt || '', so: 0, bravo: null }; DOT.ct.push(r); } Object.assign(r, q[m]); tinhDem(r); }); }
  function tinhDem(r) { const v = CHO.map(c => r[c[0]]); r.dem = v.every(x => x == null || x === '') ? null : v.reduce((t, x) => t + (Number(x) || 0), 0); }
  function veDot() {
    const d = DOT, ct = d.ct;
    $('#khKiT').textContent = d.ky + ' · ' + d.ngay + (d.cung ? ' · kiểm chung: ' + d.cung : '');
    const dem = ct.filter(r => r.dem != null), lech = dem.filter(r => r.dem !== r.so), lechB = dem.filter(r => r.bravo != null && r.dem !== r.bravo);
    $('#khKi1').textContent = dem.length + '/' + ct.length; $('#khKi2').textContent = lech.length; $('#khKi3').textContent = lechB.length;
    const n = Object.keys(hangCho()).length;
    $('#khKiCho').hidden = !n; $('#khKiCho').textContent = `Còn ${n} mã chưa gửi lên máy chủ (mất mạng?) · app tự gửi lại, đừng tải lại trang khi chưa gửi xong.`;
    const cnt = f => ct.filter(f).length;
    const F = { chua: r => r.dem == null, lech: r => r.dem != null && (r.dem !== r.so || (r.bravo != null && r.dem !== r.bravo)), roi: r => r.dem != null, all: () => true };
    $('#khKiF').innerHTML = [['chua', 'Chưa đếm'], ['lech', 'Lệch'], ['roi', 'Đã đếm'], ['all', 'Tất cả']].map(f => `<button class="pill${DF === f[0] ? ' on' : ''}" type="button" data-f="${f[0]}">${f[1]} · ${cnt(F[f[0]])}</button>`).join('');
    const q = norm($('#khKiQ').value);
    let ds = ct.filter(F[DF]); if (q) ds = ds.filter(r => norm(r.ma + ' ' + r.ten).includes(q));
    $('#khKiList').innerHTML = ds.length ? ds.map(r => theDem(r)).join('') : `<div class="empty small">${q ? 'Không có mã phù hợp.' : DF === 'chua' ? 'Đã đếm hết. Xem "Lệch" rồi bấm Chốt đợt kiểm.' : 'Không có mã.'}</div>`;
  }
  function theDem(r) {
    const lech = r.dem != null && r.dem !== r.so, lechB = r.dem != null && r.bravo != null && r.dem !== r.bravo;
    return `<div class="kc${r.dem != null ? ' done' : ''}${lech || lechB ? ' lech' : ''}" data-ma="${esc(r.ma)}">
      <div class="kc-h"><div style="min-width:0"><b>${esc(r.ten || r.ma)}</b><span class="mono small muted" style="display:block">${esc(r.ma)} · ${esc(r.dvt)}</span>${r.soCho && CHO.some(c => r.soCho[c[0]]) ? `<span class="small muted" style="display:block">Sổ: ${CHO.filter(c => r.soCho[c[0]]).map(c => c[1] + ' ' + fm(r.soCho[c[0]])).join(' · ')}</span>` : ''}</div>
        <div class="kc-so"><span>Sổ app <b class="mono">${fm(r.so)}</b></span><span>Bravo <b class="mono">${r.bravo == null ? '—' : fm(r.bravo)}</b></span><span>Đếm <b class="mono" style="${lech || lechB ? 'color:var(--bad)' : r.dem != null ? 'color:var(--ok)' : ''}">${r.dem == null ? '—' : fm(r.dem)}</b></span></div></div>
      <div class="kc-cho">${CHO.map(c => `<div class="st"><span>${c[1]}</span><div><button type="button" data-b="${c[0]}" data-d="-1">−</button><input class="mono" inputmode="numeric" data-c="${c[0]}" value="${r[c[0]] == null ? '' : r[c[0]]}" placeholder="–"><button type="button" data-b="${c[0]}" data-d="1">+</button></div></div>`).join('')}</div>
      <input class="inp kc-ghi" data-g="1" value="${esc(r.ghi || '')}" placeholder="Ghi chú (VD: 2 cái ở P.DV, Chi lấy 2 chưa trừ sổ)">
      <div class="kc-f small muted">${r.luc ? 'Lưu ' + esc(r.luc) : ''}${r.dem == null ? ' <button type="button" class="btn sm" data-khong="1">Không có hàng (0)</button>' : ''}</div></div>`;
  }
  function doiSo(ma, patch) {
    const r = DOT.ct.find(x => x.ma === ma); if (!r) return;
    Object.assign(r, patch); tinhDem(r);
    const q = store.get(QK) || {}; if (q.dot !== DOT.id) { q.dot = DOT.id; q.items = {}; }
    q.items[ma] = { kho: r.kho, tu: r.tu, xe: r.xe, dv: r.dv, ghi: r.ghi || '', ten: r.ten, dvt: r.dvt }; store.set(QK, q);
    const card = $(`#khKiList .kc[data-ma="${CSS.escape(ma)}"]`);
    if (card) { const tmp = document.createElement('div'); tmp.innerHTML = theDem(r); const nw = tmp.firstElementChild; const f = document.activeElement && card.contains(document.activeElement) ? document.activeElement.dataset : null; card.replaceWith(nw); if (f) { const el = f.c ? nw.querySelector(`[data-c="${f.c}"]`) : f.g ? nw.querySelector('[data-g]') : null; if (el) { el.focus(); const v = el.value; el.value = ''; el.value = v; } } }
    const dem = DOT.ct.filter(x => x.dem != null);
    $('#khKi1').textContent = dem.length + '/' + DOT.ct.length; $('#khKi2').textContent = dem.filter(x => x.dem !== x.so).length; $('#khKi3').textContent = dem.filter(x => x.bravo != null && x.dem !== x.bravo).length;
    clearTimeout(QT); QT = setTimeout(guiSo, 1200);
  }
  async function guiSo() {
    if (guiDang || !DOT) return;
    const q = store.get(QK); if (!q || q.dot !== DOT.id || !Object.keys(q.items || {}).length) return veCho();
    guiDang = true;
    const gui = JSON.parse(JSON.stringify(q.items));
    try {
      const kq = await api('khoDem', DOT.id, Object.keys(gui).map(m => Object.assign({ ma: m }, gui[m])));
      const q2 = store.get(QK) || {};
      Object.keys(gui).forEach(m => { if (q2.items && JSON.stringify(q2.items[m]) === JSON.stringify(gui[m])) delete q2.items[m]; const r = DOT.ct.find(x => x.ma === m); if (r) r.luc = kq.luc.slice(0, 5); });
      store.set(QK, q2);
      $$('#khKiList .kc').forEach(c => { const r = DOT.ct.find(x => x.ma === c.dataset.ma); const f = c.querySelector('.kc-f'); if (r && f && gui[r.ma] && !f.textContent.startsWith('Lưu')) f.firstChild ? f.insertAdjacentText('afterbegin', 'Lưu ' + r.luc) : (f.textContent = 'Lưu ' + r.luc); });
    } catch (e) {
      if (!/mạng|kết nối|bận/i.test(String(e))) toast(e, 1);
      clearTimeout(QT); QT = setTimeout(guiSo, 15000);
    } finally { guiDang = false; veCho(); if (Object.keys((store.get(QK) || {}).items || {}).length && !QT) QT = setTimeout(guiSo, 3000); }
  }
  function veCho() { const n = Object.keys(hangCho()).length; $('#khKiCho').hidden = !n; if (n) $('#khKiCho').textContent = `Còn ${n} mã chưa gửi lên máy chủ · app tự gửi lại, đừng tải lại trang khi chưa gửi xong.`; }
  window.addEventListener('online', () => { if (DOT) guiSo(); });
  $('#khKiF').onclick = e => { const p = e.target.closest('.pill'); if (p) { DF = p.dataset.f; veDot(); } };
  $('#khKiQ').oninput = () => DOT && veDot();
  $('#khKiList').addEventListener('click', e => {
    const card = e.target.closest('.kc'); if (!card) return;
    const b = e.target.closest('[data-b]');
    if (b) { const r = DOT.ct.find(x => x.ma === card.dataset.ma); const k = b.dataset.b; doiSo(r.ma, { [k]: Math.max(0, (Number(r[k]) || 0) + Number(b.dataset.d)) }); return; }
    if (e.target.closest('[data-khong]')) doiSo(card.dataset.ma, { kho: 0 });
  });
  $('#khKiList').addEventListener('change', e => {
    const t = e.target, card = t.closest('.kc'); if (!card) return;
    if (t.dataset.c) doiSo(card.dataset.ma, { [t.dataset.c]: t.value.trim() === '' ? null : Math.max(0, nb(t.value)) });
    if (t.dataset.g) doiSo(card.dataset.ma, { ghi: t.value });
  });
  $('#khKiThem').onclick = async () => {
    const ma = await hoi('Mã SP của hàng đếm được mà danh sách chưa có:', 'Mã SP', 'Tiếp'); if (!ma) return;
    const m = ma.trim().toUpperCase(); if (DOT.ct.some(x => x.ma === m)) { DF = 'all'; $('#khKiQ').value = m; return veDot(); }
    const inf = maInfo(m), ten = inf ? inf.ten : (await hoi('Tên hàng của mã ' + m + ':', 'Tên hàng', 'Thêm')) || '';
    DOT.ct.push({ ma: m, ten, dvt: inf ? inf.dvt : '', so: inf && inf.ton != null ? inf.ton : 0, bravo: null, gia: inf ? inf.gia : 0 });
    DF = 'all'; $('#khKiQ').value = m; veDot();
  };
  $('#khKiMoBtn').onclick = () => busy($('#khKiMoBtn'), 'Đang mở đợt', async () => {
    try {
      let bravo = [];
      const f = $('#khKiFile').files[0]; if (f) bravo = await docBravo(f);
      const d = await api('khoDotMo', { ky: $('#khKiKy').value.trim() || $('#khKiKy').placeholder, ngay: vn($('#khKiNgay').value || today()), cung: $('#khKiCung').value.trim(), bravo });
      nap(d); DOT = null; DF = 'chua'; $('#khKiFile').value = ''; toast('Đã mở đợt kiểm' + (bravo.length ? ' · ' + bravo.length + ' mã từ file Bravo' : '')); draw();
    } catch (e) { toast(e, 1); }
  });
  $('#khKiChot').onclick = () => {
    const dem = DOT.ct.filter(r => r.dem != null), chua = DOT.ct.length - dem.length, lech = dem.filter(r => r.dem !== r.so);
    if (Object.keys(hangCho()).length) return toast('Còn số đếm chưa gửi lên máy chủ. Vui lòng chờ gửi xong.', 1);
    $('#khChotTxt').innerHTML = `Đã đếm <b>${dem.length}/${DOT.ct.length}</b> mã${chua ? ` · <b style="color:var(--warn)">${chua} mã chưa đếm</b> (giữ nguyên tồn)` : ''} · <b>${lech.length}</b> mã lệch sổ app.` +
      (lech.length ? '<div class="small" style="margin-top:6px">' + lech.slice(0, 12).map(r => `${esc(r.ten || r.ma)}: sổ ${fm(r.so)} → đếm ${fm(r.dem)}`).join('<br>') + (lech.length > 12 ? '<br>…' : '') + '</div>' : '');
    $('#khChotDc').checked = true;
    openDlg('khChotDlg');
  };
  $('#khChotOk').onclick = () => busy($('#khChotOk'), 'Đang chốt', async () => {
    try {
      const id = DOT.id;
      const d = await api('khoDotChot', id, $('#khChotDc').checked);
      nap(d); closeDlg('khChotDlg'); toast('Đã chốt đợt kiểm' + (d.dcId ? ' · tồn app đã khớp thực đếm (' + d.dcId + ')' : ''));
      store.del(QK); DOT = await api('khoDot', id); inKiem(true); draw();
    } catch (e) { toast(e, 1); }
  });
  $('#khKiHuy').onclick = () => busy($('#khKiHuy'), '', async () => {
    if (!(await hoi('Hủy đợt kiểm đang làm (mở nhầm)? Số đã đếm vẫn còn trong sheet KIEM_CT.', '', 'Hủy đợt'))) return;
    try { const d = await api('khoDotHuy', DOT.id); nap(d); DOT = null; store.del(QK); draw(); } catch (e) { toast(e, 1); }
  });
  $('#khKiIn').onclick = () => inKiem(false);
  $('#khKiCu').onclick = e => { const tr = e.target.closest('tr[data-dot]'); if (!tr) return; busy($('#khKiIn'), '', async () => { try { DOT = await api('khoDot', tr.dataset.dot); inKiem(true); DOT = null; } catch (x) { toast(x, 1); } }); };
  /** Bảng kết quả kiểm (in / xem): mỗi mã 1 dòng, 4 chỗ, thực đếm, sổ app, Bravo, lệch */
  function inKiem(xem) {
    const d = DOT, ct = d.ct.slice().sort((a, b) => a.ma < b.ma ? -1 : 1);
    const th = ['STT', 'Mã số', 'Tên mặt hàng', 'Đvt', 'Bravo', 'Sổ app', 'Kho phụ kiện', 'Tủ trưng bày', 'Xe trưng bày', 'Kho dịch vụ', 'Thực đếm', 'Lệch', 'Ghi chú'];
    const c = 'border:1px solid #000;padding:2pt 3pt;font-size:10pt;vertical-align:middle', n = c + ';text-align:right;font-family:inherit';
    let h = `<p style="text-align:center;font-size:14pt;font-weight:bold;margin:0 0 2pt">KẾT QUẢ KIỂM KHO PHỤ KIỆN · ${esc(d.ky.toUpperCase())}</p><p style="text-align:center;font-size:11pt;margin:0 0 8pt">Ngày kiểm ${esc(d.ngay)} · ${esc(d.id)} · ${esc(d.tt)}${d.cung ? ' · kiểm chung: ' + esc(d.cung) : ''}</p>`;
    h += `<table style="width:100%;border-collapse:collapse"><tr>${th.map(x => `<th style="${c};font-weight:bold;text-align:center">${x}</th>`).join('')}</tr>` + ct.map((r, i) => {
      const l = r.dem == null ? '' : r.dem - (r.bravo != null ? r.bravo : r.so);
      return `<tr><td style="${c};text-align:center">${i + 1}</td><td style="${c}">${esc(r.ma)}</td><td style="${c}">${esc(r.ten)}</td><td style="${c};text-align:center">${esc(r.dvt)}</td><td style="${n}">${r.bravo == null ? '' : fm(r.bravo)}</td><td style="${n}">${fm(r.so)}</td>` +
        CHO.map(k => `<td style="${n}">${r[k[0]] == null || r[k[0]] === '' ? '' : fm(r[k[0]])}</td>`).join('') + `<td style="${n};font-weight:bold">${r.dem == null ? '' : fm(r.dem)}</td><td style="${n};font-weight:bold">${l === '' || l === 0 ? '' : (l > 0 ? '+' : '') + fm(l)}</td><td style="${c}">${esc(r.ghi || '')}</td></tr>`;
    }).join('') + '</table>';
    h += `<p style="font-size:10pt;margin:6pt 0">Lệch = thực đếm − Bravo (không có số Bravo thì so với sổ app).</p>`;
    h += ky([['NGƯỜI KIỂM CHUNG', d.cung || ''], ['NGƯỜI KIỂM', K.giay.nguoi]]);
    if (xem) { $('#khKqA4').innerHTML = h; $('#khKqT').textContent = d.ky + ' · ' + d.tt; openDlg('khKqDlg'); KQ = h; return; }
    inA4(h.replace('<table', '<table'), 'Kết quả kiểm kho');
  }
  let KQ = '';
  $('#khKqIn').onclick = () => inA4(KQ, $('#khKqT').textContent);

  $('#khNhThem').onclick = () => { NH.dong.push({}); drawNhap(); };
  $('#khXuThem').onclick = () => { XU.dong.push({}); drawXuat(); };
  $('#khMuThem').onclick = () => { MU.dong.push({}); drawMua(); };

  /* ---------- 6 · Lịch sử ---------- */
  function drawSo() {
    const q = norm($('#khSoQ').value);
    const nhom = { all: () => true, nhap: p => p.loai === 'nhap' || p.loai === 'dauky', xuat: p => ['sale', 'mkt', 'noibo'].includes(p.loai), dieuchinh: p => p.loai === 'dieuchinh' || p.loai === 'chuyen', demua: p => p.loai === 'demua', huy: p => p.tt === 'Hủy' };
    const ten = { all: 'Tất cả', nhap: 'Nhập', xuat: 'Xuất', dieuchinh: 'Điều chỉnh · chuyển chỗ', demua: 'Đề xuất mua', huy: 'Đã hủy' };
    const cnt = k => K.phieu.filter(p => (k === 'huy' || p.tt !== 'Hủy') && nhom[k](p)).length;
    $('#khSoF').innerHTML = Object.keys(nhom).map(k => `<button class="pill${soF === k ? ' on' : ''}" type="button" data-f="${k}">${ten[k]} · ${cnt(k)}</button>`).join('');
    let ds = K.phieu.filter(p => (soF === 'huy' || p.tt !== 'Hủy') && nhom[soF](p));
    if (q) ds = ds.filter(p => norm([p.id, p.kh, p.sk, p.sale, p.nhan, p.cc, p.ghi, p.ma, K.loai[p.loai]].join(' ')).includes(q));
    $('#khSoBody').innerHTML = ds.length ? ds.map(p => `<tr data-id="${esc(p.id)}" style="cursor:pointer">
      <td><b class="mono">${esc(p.id)}</b><span class="sub2">${esc(p.ngay)}</span></td>
      <td><span class="chip ${p.tt === 'Hủy' ? 'bad' : LOAI_CHIP[p.loai] || 'mute'}">${esc(K.loai[p.loai] || p.loai)}</span></td>
      <td style="max-width:380px">${esc(p.kh || p.nhan || [p.nguon, p.ncc].filter(Boolean).join(' · ') || p.cc || '')}${p.sk ? `<span class="sub2 mono">${esc(p.sk)}${p.sale ? ' · ' + esc(p.sale) : ''}</span>` : p.cc && (p.kh || p.nhan) ? `<span class="sub2">${esc(p.cc)}</span>` : ''}<span class="sub2">${esc(p.tom)}</span></td>
      <td class="mono" style="text-align:right">${p.dong}</td><td class="mono" style="text-align:right">${p.tong ? fm(p.tong) : '—'}</td></tr>`).join('')
      : '<tr><td colspan="5"><div class="empty small">Không có phiếu.</div></td></tr>';
  }
  $('#khSoF').onclick = e => { const p = e.target.closest('.pill'); if (p) { soF = p.dataset.f; drawSo(); } };
  $('#khSoQ').oninput = () => drawSo();
  let PH = null;
  $('#khSoBody').onclick = e => { const tr = e.target.closest('tr[data-id]'); if (tr) moPhieu(tr.dataset.id); };
  function moPhieu(id, nut) {
    busy(nut || $('#khSoQ'), '', async () => {
      try {
        PH = await api('khoGet', id);
        $('#khPhT').textContent = (K.loai[PH.loai] || PH.loai) + ' · ' + PH.id;
        $('#khPhInfo').innerHTML = [['Ngày', PH.ngay], ['Nguồn', PH.nguon], ['Nhà cung cấp', PH.ncc], ['Khách hàng', PH.kh], ['Số khung', PH.sk], ['Loại xe', PH.lx], ['Sale', PH.sale], ['Người nhận', PH.nhan], ['Căn cứ', PH.cc], ['Ghi chú', PH.ghi], ['Trạng thái', PH.tt], ['Tạo lúc', PH.tao]]
          .filter(x => x[1]).map(x => `<div class="kv"><span>${x[0]}</span><b>${esc(x[1])}</b></div>`).join('');
        $('#khPhDong').innerHTML = PH.dong.map(r => `<tr><td class="mono small">${esc(r.ma)}</td><td>${esc(r.ten)}${r.d ? `<span class="sub2">${esc((CHO.find(c => c[0] === r.vt) || CHO[0])[1])}</span>` : ''}</td><td class="mono" style="text-align:right">${fm(r.sl)}</td><td class="mono" style="text-align:right;${r.d > 0 ? 'color:var(--ok)' : r.d < 0 ? 'color:var(--bad)' : ''}">${r.d ? (r.d > 0 ? '+' : '') + fm(r.d) : '—'}</td></tr>`).join('');
        $('#khPhIn').hidden = PH.loai !== 'sale' || PH.tt === 'Hủy'; $('#khPhInMua').hidden = PH.loai !== 'demua';
        $('#khPhHuy').hidden = PH.tt === 'Hủy' || PH.loai === 'dauky';
        $('#khPhCccd').value = ''; $('#khPhDc').value = '';
        openDlg('khPhDlg');
      } catch (x) { toast(x, 1); }
    });
  };
  const inLai = mau => { const I = { cccd: $('#khPhCccd').value, dc: $('#khPhDc').value, dd: '' }; return mau === 'bbbg' ? htmlBbbg(PH, I) : htmlDnhd(PH, I).html; };
  $('#khPhBbbg').onclick = () => inA4(inLai('bbbg'), 'Biên bản bàn giao');
  $('#khPhDnhd').onclick = () => inA4(inLai('dnhd'), 'Giấy đề nghị xuất hóa đơn');
  $('#khPhInMua').onclick = () => inA4(htmlMua(Object.assign({}, PH, { ngay: iso(PH.ngay) })).html, 'Phiếu đề xuất mua hàng hóa');
  $('#khPhHuy').onclick = () => busy($('#khPhHuy'), 'Đang hủy', async () => {
    closeDlg('khPhDlg');
    const ly = await hoi('Hủy phiếu ' + PH.id + '? Tồn sẽ trả lại như trước khi ghi phiếu.', 'Lý do hủy', 'Hủy phiếu'); if (ly == null) return openDlg('khPhDlg');
    try { const d = await api('khoHuy', PH.id, ly); nap(d); closeDlg('khPhDlg'); toast('Đã hủy ' + PH.id); draw(); } catch (e) { toast(e, 1); }
  });
})();
