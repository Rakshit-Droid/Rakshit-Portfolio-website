import '@fontsource-variable/hanken-grotesk';
import './style.css';

const root = document.documentElement;// The page is already complete as HTML. 3D is added on top, and any failure leaves the plain version showing.
const version = new URLSearchParams(location.search).has('bubble') ? import('./bubble') : import('./crystal');
version.then(({ startHero }) => startHero()).catch((err) => {
  root.classList.remove('gl');
  console.warn('3D is not available, showing the still version.', err);
});
