async function loadStatus() {
  const element = document.getElementById('status');

  try {
    const response = await fetch('/api/status');
    if (!response.ok) throw new Error('API request failed');

    const result = await response.json();
    element.textContent = `${result.application}: ${result.status}`;
  } catch {
    element.textContent = 'Application status unavailable';
  }
}

loadStatus();
