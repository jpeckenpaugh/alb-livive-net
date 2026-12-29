import {controls, stopVoice} from './audio.js'

const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char])

const link = (url, label) =>
  `<a href="${url}" target="_blank" rel="noopener">${esc(label)} ↗</a>`

let lastTopic

export function roundFact(code, app) {
  const rows = app.factRows(code)
  const choices = rows.filter(row => row.topic !== lastTopic)
  const pool = choices.length ? choices : rows
  const fact = pool[Math.floor(Math.random() * pool.length)]
  lastTopic = fact.topic
  return fact
}

export function factCard(code, app, highlight) {
  const t = (key, vars) => app.t(key, vars)
  const facts = app.rootFact(code)
  const country = app.country(code)
  const rows = app.factRows(code)
  return `<article class="learn"><h3>${esc(t('ui.fiveFacts', {country: country.name}))}</h3>
 ${rows.map(row => `<div${row.topic === highlight ? ' class="featured"' : ''}><b>${esc(row.title)}</b> ${esc(row.detail)}</div>`).join('')}
 <details><summary>${esc(t('ui.sources'))}</summary>
 ${facts.site ? link('https://whc.unesco.org/en/list/' + facts.site[2] + '/', t('ui.sourceUnesco')) : ''}
 ${facts.population ? link('https://data.worldbank.org/indicator/SP.POP.TOTL?locations=' + code.toUpperCase(), t('ui.sourceWorldBank')) : ''}
 ${link('https://github.com/mledoze/countries', t('ui.sourceCountries'))}
 </details></article>`
}

export function study(main, home, flag, shuffle, app) {
  const t = (key, vars) => app.t(key, vars)
  let query = '', region = '', list = app.searchCountries('', ''), scroll = 0

  function screen(html) {
    stopVoice()
    main.innerHTML = '<section class="study">' + html + '</section>'
    window.scrollTo(0, 0)
  }

  function browse() {
    const regionOptions = app.sortedRegions().map(item =>
      `<option value="${esc(item.id)}">${esc(item.label)}</option>`).join('')
    screen(`<nav><button class="back">← ${esc(t('ui.home'))}</button><button class="manage quiz">${esc(t('ui.trueFalseQuiz'))} →</button></nav>
     <h1>${esc(t('ui.encyclopediaTitle'))}</h1>
     <div class="filters"><input type="search" aria-label="${esc(t('ui.searchAria'))}" placeholder="${esc(t('ui.searchPlaceholder'))}">
     <select aria-label="${esc(t('ui.regionAria'))}"><option value="">${esc(t('ui.allRegions'))}</option>
     ${regionOptions}</select></div>
     <p class="count" role="status"></p><div class="shelf"></div>`)
    main.querySelector('.back').onclick = home
    main.querySelector('.quiz').onclick = () => quiz()
    const search = main.querySelector('input'), filter = main.querySelector('select')
    search.value = query
    filter.value = region
    function refresh() {
      query = search.value
      region = filter.value
      list = app.searchCountries(query, region)
      main.querySelector('.count').textContent = list.length
        ? t(list.length === 1 ? 'ui.countryCountOne' : 'ui.countryCountMany', {count: list.length})
        : t('ui.noResults')
      main.querySelector('.quiz').disabled = !list.length
      main.querySelector('.shelf').innerHTML = list.map((c, i) =>
        `<button data-index="${i}">${flag(c.code)}<b>${esc(c.name)}</b><em>${esc(c.capital)}</em></button>`).join('')
    }
    search.oninput = filter.onchange = refresh
    main.querySelector('.shelf').onclick = event => {
      const button = event.target.closest('button')
      if (button) {
        scroll = window.scrollY
        detail(+button.dataset.index)
      }
    }
    refresh()
    window.scrollTo(0, scroll)
  }

  function detail(i) {
    const c = list[i]
    const role = c.seat ? t('ui.seatOfGovernment') : t('ui.capital')
    const languageLabel = c.languages.length === 1
      ? t('ui.languageLabelOne')
      : t('ui.languageLabelMany')
    screen(`<nav><button class="back">← ${esc(t('ui.encyclopediaTitle'))}</button><b>${esc(t('ui.position', {current: i + 1, total: list.length}))}</b></nav>
     <div class="spread"><div>${flag(c.code)}<h1>${esc(c.name)}</h1><p>${esc(c.region)}</p>
     <p>${esc(t('ui.detailLine', {label: role, value: c.capital}))}<br>${esc(t('ui.detailLine', {label: languageLabel, value: app.joinList(c.languageNames)}))}</p>
     <button id="replay">▶ ${esc(t('ui.listenCountryCapital'))}</button></div>${factCard(c.code, app)}</div>
     <nav><button class="prev">← ${esc(t('ui.previous'))}</button><button class="next">${esc(t('ui.next'))} →</button></nav>`)
    main.querySelector('.back').onclick = browse
    const prev = main.querySelector('.prev'), next = main.querySelector('.next')
    prev.disabled = i === 0
    next.disabled = i === list.length - 1
    prev.onclick = () => detail(i - 1)
    next.onclick = () => detail(i + 1)
    controls(['answer.country.' + c.code, 'answer.capital.' + c.code])
  }

  function quiz() {
    const deck = shuffle(list).slice(0, 5)
    if (!deck.length) {
      browse()
      return
    }
    let index = 0, score = 0
    const types = shuffle(['area', 'region', 'domain', 'population', 'flag', 'capital'])
    function ask() {
      const c = deck[index]
      const facts = app.rootFact(c.code)
      const truth = Math.random() < .5
      let type = types[index % types.length]
      if (type === 'population' && !facts.population) type = 'area'
      if (type === 'area' && facts.site && Math.random() < .6) type = 'heritage'
      const needsOption = type === 'region' || type === 'capital' || type === 'domain' || type === 'flag'
      const optionCode = truth ? c.code : (needsOption ? app.pickQuizOption(c.code, type) : undefined)
      const q = app.makeQuizQuestion({type, targetCode: c.code, optionCode, truth})
      screen(`<nav><button class="back">← ${esc(t('ui.encyclopediaTitle'))}</button>${esc(t('ui.questionPosition', {index: index + 1, total: deck.length}))}</nav>
       <div class="question">${flag(c.code)}<h2>${esc(q.header)}</h2>
       <p>${esc(q.claim)}</p><div class="choices"><button>${esc(t('ui.trueWord'))}</button><button>${esc(t('ui.falseWord'))}</button></div>
       <p role="status"></p><button hidden class="continue">${esc(index + 1 === deck.length ? t('ui.seeResult') : t('ui.nextQuestion') + ' →')}</button></div>`)
      main.querySelector('.back').onclick = browse
      const buttons = main.querySelectorAll('.question .choices button')
      buttons.forEach((button, i) => button.onclick = () => {
        const right = (i === 0) === q.truth
        if (right) score++
        buttons.forEach(item => item.disabled = true)
        buttons[q.truth ? 0 : 1].classList.add('right')
        if (!right) button.classList.add('wrong')
        const feedback = right
          ? t('quiz.correct', {explanation: q.explanation})
          : t(q.truth ? 'quiz.wrongTrue' : 'quiz.wrongFalse', {explanation: q.explanation})
        main.querySelector('[role=status]').textContent = feedback
        const advance = main.querySelector('.continue')
        advance.hidden = false
        advance.onclick = () => {
          if (++index < deck.length) {
            ask()
            return
          }
          screen(`<h1>${esc(t('ui.scoreOutOf', {score, total: deck.length}))}</h1>
           <p>${esc(t('ui.practiceDone'))}</p>
           <button class="manage">${esc(t('ui.practiceAgain'))}</button> <button class="back">${esc(t('ui.backEncyclopedia'))}</button>`)
          main.querySelector('.manage').onclick = quiz
          main.querySelector('.back').onclick = browse
        }
      })
    }
    ask()
  }

  browse()
}
