// Runs at the head of the hosted page, before the game. A browser may hold an old copy of the page for minutes, and a tab
// may stay open for weeks; the files it names are gone once a newer version is out. So the page asks which version is
// published: before play has begun it goes there by itself, later it offers to. Orders are saved as they are given.
((mine, soon) => {
  const address = new URL(location.href), tried = address.searchParams.get('v');
  if (tried) { address.searchParams.delete('v'); history.replaceState(history.state, '', address); }
  let declined = null;
  const move = to => { address.searchParams.set('v', to); location.replace(address); };
  const offer = to => {
    if (declined === to || document.getElementById('newer-version')) return;
    const bar = document.createElement('div'), go = document.createElement('button'), later = document.createElement('button');
    bar.id = 'newer-version'; bar.setAttribute('role', 'status'); bar.append('A newer version of the game is out. '); go.textContent = 'Load it'; later.textContent = 'Later';
    go.onclick = () => move(to); later.onclick = () => { declined = to; bar.remove(); }; bar.append(go, ' ', later); document.body.append(bar);
  };
  const look = async starting => {
    try {
      const answer = await fetch('play/version.json', { cache: 'no-store' }); if (!answer.ok) return;
      const { build } = await answer.json(); if (build === mine) return;
      if (starting && performance.now() < soon) { if (tried !== build) move(build); } else offer(build);
    } catch { /* No network: the copy at hand is good enough. */ }
  };
  look(true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(false); });
})('BUILD', 5000);
