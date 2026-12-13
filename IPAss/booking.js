/* booking.js  (TripLink)
   Shared data + booking logic. Load it BEFORE other scripts:  <script src="booking.js"></script>
   Storage keys (same as package-details.html):
     triplink_user [{name, role}] | triplink_compare [ids, max 3] | triplink_itinerary [ids]
     triplink_bookings [{id,packageId,travelers,total,status,requestedOn}] | triplink_saved_itineraries */
const TL = (() => {
  const K = {user:'triplink_user', cmp:'triplink_compare', itin:'triplink_itinerary', book:'triplink_bookings', saved:'triplink_saved_itineraries'};
  /* Sample data, same ids as package-details.html. Replace pkg() with fetch('/api/packages/' + id) later. */
  const PACKAGES = [
    {id:1,title:"Lalibela Rock-Hewn Churches Weekend",destination:"Lalibela",agency:"Sample Tours PLC",verified:true,price:8500,start:"2027-01-08",end:"2027-01-10",seats:12,rating:4.5,reviews:2,
     services:["Return flights from Addis Ababa","2 nights in a 3-star hotel","Breakfast and dinner","Licensed local guide","Church entrance fees","Airport transfers"]},
    {id:2,title:"Simien Mountains Trek",destination:"Gondar",agency:"Highland Routes",verified:true,price:14200,start:"2027-02-12",end:"2027-02-16",seats:0,rating:5,reviews:1,
     services:["Park entrance and scout fees","Camping equipment","All meals on the trek","Licensed guide","Transport from Gondar"]},
    {id:3,title:"Danakil Depression Expedition",destination:"Afar",agency:"Rift Valley Explorers",verified:false,price:21000,start:"2027-03-05",end:"2027-03-09",seats:4,rating:0,reviews:0,
     services:["4x4 transport","Camp equipment and meals","Armed escort","Guide"]}
  ];
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => Number(n).toLocaleString('en-US') + ' ETB';
  const day = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'});
  const days = p => Math.round((new Date(p.end) - new Date(p.start)) / 864e5) + 1;
  const pkg = id => PACKAGES.find(p => p.id === Number(id));
  const user = () => get(K.user, null);
  const overlap = (a, b) => a.start <= b.end && b.start <= a.end;

  /* Navigation bar for every page (FR-1.6: Customer menu) */
  function nav(current) {
    const u = user(), n = get(K.cmp, []).length, i = get(K.itin, []).length;
    const L = (href, t, key) => '<a class="link' + (key === current ? ' cur' : '') + '" href="' + href + '">' + t + '</a>';
    document.querySelector('#nav').innerHTML = '<a class="logo" href="index.html">TripLink</a>' + L('index.html','Home','home') + L('search.html','Packages','search') +
      L('compare.html','Compare (' + n + ')','compare') + L('trip-builder.html','My Itinerary (' + i + ')','itin') +
      (u ? '<span>Hello, ' + esc(u.name) + '</span><button id="logout">Logout</button>' : L('login.html','Login','login') + L('register-customer.html','Register','reg'));
    const lo = document.querySelector('#logout');
    if (lo) lo.onclick = () => { localStorage.removeItem(K.user); location.reload(); };
  }

  /* Booking request (FR-6.1 to FR-6.3). Seats are NOT reduced here; the agency confirms later (FR-6.6). */
  function requestBooking(id, travelers) {
    const u = user(), p = pkg(id), n = Number(travelers);
    if (!u || u.role !== 'customer') return {ok:false, msg:'Please log in as a Customer to send a booking request.', login:true};
    if (!p) return {ok:false, msg:'Package not found.'};
    if (!Number.isInteger(n) || n < 1) return {ok:false, msg:'Enter a whole number of travelers (at least 1).'};
    if (p.seats === 0) return {ok:false, msg:p.title + ' is full.'};
    if (n > p.seats) return {ok:false, msg:p.title + ': only ' + p.seats + ' seat(s) available.'};
    const list = get(K.book, []);
    list.push({id:Date.now() + id, packageId:p.id, travelers:n, total:p.price * n, status:'Pending', requestedOn:new Date().toISOString().slice(0, 10)});
    set(K.book, list);
    return {ok:true, msg:p.title + ': request sent (Pending).'};
  }
  const statusOf = id => { const l = get(K.book, []).filter(b => b.packageId === Number(id)); return l.length ? l[l.length - 1].status : null; };
  return {K, PACKAGES, get, set, esc, money, day, days, pkg, user, overlap, nav, requestBooking, statusOf};
})();