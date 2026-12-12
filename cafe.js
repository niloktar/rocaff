export const menu = [
  {id:'cappuccino', name:'Cappuccino', category:'Sıcak', price:120, desc:'Yoğun espresso, kadifemsi süt ve bol süt köpüğü.', image:'cup'},
  {id:'latte', name:'Caffè Latte', category:'Sıcak', price:120, desc:'Espresso ve yumuşak, buharda ısıtılmış süt.', image:'cup'},
  {id:'espresso', name:'Espresso', category:'Sıcak', price:95, desc:'Karamel notaları ve yoğun kremasıyla kısa bir klasik.', image:'espresso'},
  {id:'filter', name:'Filtre Kahve', category:'Sıcak', price:105, desc:'Taze demlenmiş, dengeli ve yumuşak içimli filtre kahve.', image:'espresso'},
  {id:'americano', name:'Americano', category:'Sıcak', price:105, desc:'Sıcak suyla açılan dengeli espresso.', image:'espresso'},
  {id:'iced', name:'Iced Latte', category:'Soğuk', price:135, desc:'Buz üzerinde taze espresso ve soğuk süt.', image:'iced'},
  {id:'cold', name:'Cold Brew', category:'Soğuk', price:140, desc:'Soğuk suda yavaş demlenen, yumuşak içimli kahve.', image:'iced'},
  {id:'mocha', name:'Mocha', category:'Sıcak', price:145, desc:'Espresso, süt ve bitter çikolata.', image:'cup'},
  {id:'chocolate', name:'Sıcak Çikolata', category:'Diğer', price:130, desc:'Sıcak süt ve yoğun kakao.', image:'cup'},
];

export const branches = [
  {id:'moda', name:'Moda', district:'Kadıköy, İstanbul', rating:4.9, lat:40.981, lng:29.024},
  {id:'karakoy', name:'Karaköy', district:'Beyoğlu, İstanbul', rating:4.8, lat:41.023, lng:28.978},
  {id:'besiktas', name:'Beşiktaş', district:'Beşiktaş, İstanbul', rating:4.7, lat:41.043, lng:29.006},
];

export const events = [
  {id:'quiz', name:'Quiz Night', day:'18 Aralık 2026', hour:'19.30', branch:'Karaköy', desc:'Takımını kur, kahveni al. Genel kültürden müziğe uzanan beş tur seni bekliyor.'},
  {id:'books', name:'Kitap Buluşması', day:'20 Aralık 2026', hour:'15.00', branch:'Moda', desc:'Okuduğun bir kitabı getir. Favori satırlarımızı kahve eşliğinde konuşalım.'},
];

export const sizes = [
  {label:'Küçük', ml:180, extra:0},
  {label:'Orta', ml:250, extra:15},
  {label:'Büyük', ml:330, extra:25},
];

export const espressoSizes = [
  {label:'Tek', ml:30, extra:0},
  {label:'Çift', ml:60, extra:15},
];

export const categories = ['Tümü','Sıcak','Soğuk','Diğer'];
export const coinValue = 1000;
export const earnRate = 1.25;
export const eventPrice = coinValue / earnRate;
export const milkExtra = 15;
export const decafExtra = 20;
export const earnedCoins = total => total * earnRate;
export const referralBonus = 100;
export const money = value => `₺${value}`;
export const coins = value => value.toLocaleString('tr-TR', {maximumFractionDigits:2});

export function distance(point, branch) {
  const radians = Math.PI / 180;
  const latitude = (branch.lat - point.latitude) * radians;
  const longitude = (branch.lng - point.longitude) * radians;
  const arc = Math.sin(latitude / 2) ** 2
    + Math.cos(point.latitude * radians) * Math.cos(branch.lat * radians) * Math.sin(longitude / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(arc)));
}

export function placeOrder(account, cart, branch, useFree) {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const eligible = cart.filter(item => item.canRedeem);
  const discount = useFree && (account.free > 0 || account.coins >= coinValue) && eligible.length
    ? Math.min(...eligible.map(item => item.price)) : 0;
  const usedStoredReward = discount > 0 && account.free > 0;
  const spentCoins = discount > 0 && !usedStoredReward ? coinValue : 0;
  const total = subtotal - discount;
  const paid = Number(total > 0);
  const earned = earnedCoins(total);
  const remainder = account.progress + paid;
  const order = {id: Date.now(), cart, branch, total, earned, discount};
  return {
    ...account, coins:account.coins - spentCoins + earned, progress:remainder % 10,
    free:account.free - Number(usedStoredReward) + Math.floor(remainder / 10),
    orders:[order, ...account.orders],
  };
}

export function reservationFor(account, id) {
  return account.reservations.find(reservation => typeof reservation === 'string'
    ? reservation === id
    : reservation.id === id);
}

export function reserveEvent(account, id, method) {
  if (!events.some(event => event.id === id) || reservationFor(account, id)) return account;
  if (method !== 'coins' && method !== 'branch') return account;
  if (method === 'coins' && account.coins < coinValue) return account;
  return {
    ...account,
    coins: account.coins - (method === 'coins' ? coinValue : 0),
    reservations: [...account.reservations, {id, method}],
  };
}
