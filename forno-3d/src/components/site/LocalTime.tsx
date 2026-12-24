import { useEffect, useState } from 'react';

const read = () => {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const hour = Number(get('hour'));
  return { time: `${get('hour')}:${get('minute')}`, open: get('weekday') !== 'Mon' && hour >= 12 && hour < 23 };
};

/** Real time at the restaurant, checked against its posted hours. */
export default function LocalTime() {
  const [now, setNow] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => setNow(read()), 15000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span>
      {now.time} IST / {now.open ? 'OVEN IS LIT' : 'OPENS 12:00'}
    </span>
  );
}
