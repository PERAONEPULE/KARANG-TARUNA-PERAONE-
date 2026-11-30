(() => {
  const $ = (id) => document.getElementById(id);
  const formatRp = (n) => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n)||0);
  const dbReady = () => window.supabase && window.PERAONE_SUPABASE_URL && window.PERAONE_SUPABASE_ANON_KEY;
  let db;
  function setMessage(text, type='') { const el=$('donationFormMessage'); if(el){el.textContent=text;el.className='donation-message '+type;} }
  async function loadLeaderboard(){
    const list=$('donationLeaderboard'); if(!list)return;
    if(!dbReady()){list.innerHTML='<li class="donation-empty">Leaderboard belum terhubung. Silakan coba lagi nanti.</li>';return;}
    try{
      db= db || window.supabase.createClient(window.PERAONE_SUPABASE_URL,window.PERAONE_SUPABASE_ANON_KEY);
      const {data,error}=await db.from('donations').select('donor_name,amount,is_anonymous').eq('status','verified').order('amount',{ascending:false}).limit(1000);
      if(error)throw error;
      const total=(data||[]).reduce((sum,row)=>sum+Number(row.amount||0),0);
      $('donationTotal').textContent=formatRp(total); $('donationCount').textContent=`${data.length} donasi terverifikasi`;
      if(!data.length){list.innerHTML='<li class="donation-empty">Belum ada donasi terverifikasi. Jadilah donatur pertama!</li>';return;}
      list.innerHTML=data.slice(0,10).map(row=>`<li><span class="donor-name">${escapeHtml(row.is_anonymous?'Donatur Anonim':(row.donor_name||'Donatur'))}</span><span class="donor-amount">${formatRp(row.amount)}</span></li>`).join('');
    }catch(e){list.innerHTML='<li class="donation-empty">Data leaderboard belum tersedia. Admin perlu menyelesaikan pengaturan donasi.</li>';console.warn('Leaderboard donasi:',e.message);}
  }
  function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  document.addEventListener('DOMContentLoaded',()=>{
    const card=$('donationFormCard');
    $('openDonationForm')?.addEventListener('click',()=>{card.hidden=false;card.scrollIntoView({behavior:'smooth',block:'start'});});
    $('closeDonationForm')?.addEventListener('click',()=>{card.hidden=true;});
    document.querySelectorAll('.donation-amounts button').forEach(btn=>btn.addEventListener('click',()=>{
      document.querySelectorAll('.donation-amounts button').forEach(b=>b.classList.remove('active'));btn.classList.add('active');$('donationAmount').value=btn.dataset.amount;
    }));
    $('donationSubmitForm')?.addEventListener('submit',async e=>{
      e.preventDefault();setMessage('');
      if(!dbReady())return setMessage('Koneksi Supabase belum tersedia. Silakan hubungi pengurus.','error');
      const amount=Number($('donationAmount').value),file=$('donationProof').files[0],anonymous=$('donorAnonymous').checked,name=$('donorName').value.trim();
      if(!Number.isFinite(amount)||amount<1000)return setMessage('Nominal minimal Rp1.000.','error');
      if(!file)return setMessage('Pilih bukti pembayaran terlebih dahulu.','error');
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)return setMessage('Bukti harus JPG, PNG, atau WEBP dan maksimal 5 MB.','error');
      const button=$('submitDonation');button.disabled=true;button.textContent='Mengirim…';
      try{
        db=db||window.supabase.createClient(window.PERAONE_SUPABASE_URL,window.PERAONE_SUPABASE_ANON_KEY);
        const ext=file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
        const path=`${crypto.randomUUID()}.${ext}`;
        const upload=await db.storage.from('donasi-bukti').upload(path,file,{contentType:file.type,upsert:false});
        if(upload.error)throw upload.error;
        const result=await db.from('donations').insert({donor_name:anonymous?'Donatur Anonim':(name||'Donatur'),amount,is_anonymous:anonymous,proof_path:path,status:'pending'});
        if(result.error){await db.storage.from('donasi-bukti').remove([path]);throw result.error;}
        e.target.reset();document.querySelectorAll('.donation-amounts button').forEach(b=>b.classList.remove('active'));
        setMessage('Bukti donasi berhasil dikirim. Status: Menunggu verifikasi admin. Terima kasih atas dukunganmu!','success');
      }catch(err){setMessage('Belum berhasil mengirim: '+err.message,'error');}
      finally{button.disabled=false;button.textContent='Kirim Bukti Donasi';}
    });
    loadLeaderboard();
  });
})();
