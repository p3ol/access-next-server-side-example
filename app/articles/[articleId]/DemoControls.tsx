'use client';

// Demo shortcuts: each link reloads the page so the paywall starts over
const SCENARIOS = [
  { label: 'Regular scenario', query: '' },
  { label: 'Forced widget (unlock)', query: '?forceWidget=unlock' },
  { label: 'Without itemId', query: '?itemId=none' },
];

const DemoControls = ({ articleId }: { articleId: number }) => {
  // Forget the Poool reader so the scenario starts from its first action
  const resetReader = () => {
    for (const domain of ['', '; domain=localhost']) {
      document.cookie = `_poool=; expires=Thu, 01 Jan 1970 00:00:00 GMT; ` +
        `path=/${domain}`;
    }

    window.location.reload();
  };

  return (
    <nav className="mt-6 flex flex-wrap items-center gap-3 text-sm">
      <a href="/" className="underline">← All articles</a>
      <span className="text-gray-400">|</span>
      { SCENARIOS.map(scenario => (
        <a
          key={scenario.label}
          href={`/articles/${articleId}${scenario.query}`}
          className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-100"
        >
          { scenario.label }
        </a>
      )) }
      <button
        type="button"
        onClick={resetReader}
        className="rounded border border-gray-300 px-2 py-1 hover:bg-gray-100"
      >
        New reader
      </button>
    </nav>
  );
};

export default DemoControls;
