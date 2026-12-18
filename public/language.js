;(() => {
  const switcher = document.querySelector('.language-switch')
  const buttons = [...switcher.querySelectorAll('[data-lang]')]
  const translations = new Map()
  const value = (en, fr) => (document.documentElement.lang === 'fr' ? fr : en)

  function render(node, attribute, pair) {
    const text = value(...pair)
    if (attribute === 'text') node.textContent = text
    else node.setAttribute(attribute, text)
  }

  function write(node, en, fr, attribute = 'text') {
    if (!translations.has(node)) translations.set(node, new Map())
    translations.get(node).set(attribute, [en, fr])
    render(node, attribute, [en, fr])
  }

  for (const [suffix, attribute] of Object.entries({
    '': 'text',
    '-label': 'aria-label',
    '-placeholder': 'placeholder',
    '-content': 'content',
  })) {
    for (const node of document.querySelectorAll('[data-fr' + suffix + ']')) {
      const en = attribute === 'text' ? node.textContent : node.getAttribute(attribute)
      write(node, en, node.getAttribute('data-fr' + suffix), attribute)
    }
  }

  function select(language, remember = false) {
    document.documentElement.lang = language
    for (const [node, fields] of translations) {
      for (const [attribute, pair] of fields) render(node, attribute, pair)
    }
    for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.lang === language)
    if (remember) {
      try {
        localStorage.setItem('aios-language', language)
      } catch {}
      const url = new URL(location.href)
      if (language === 'fr') url.searchParams.set('lang', 'fr')
      else url.searchParams.delete('lang')
      history.replaceState(history.state, '', url)
    }
    document.dispatchEvent(new Event('aios-language-change'))
  }

  const explicit = new URLSearchParams(location.search).get('lang')
  let saved
  try {
    saved = localStorage.getItem('aios-language')
  } catch {}
  select(explicit === 'fr' || (explicit !== 'en' && saved === 'fr') ? 'fr' : 'en')
  for (const button of buttons) button.onclick = () => select(button.dataset.lang, true)
  switcher.hidden = false

  window.aiosLanguage = { write, value }
})()
