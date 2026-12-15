const showMenu = (toggleId, navId) => {
    const toggle = document.getElementById(toggleId)
    const nav = document.getElementById(navId)

    if (toggle && nav) {
        toggle.addEventListener('click', () => {
            nav.classList.toggle('show')
        })
    }
}

showMenu('navToggle', 'navMenu')

const navLink = document.querySelectorAll('.navLink')
const sections = document.querySelectorAll('section')
const header = document.querySelector('.lHeader')
const scrollAreas = [...sections, document.querySelector('.footer')]
const motionAllowed = window.matchMedia('(prefers-reduced-motion: no-preference)')
const titleTimers = new WeakMap()

function prepareTitle(title) {
    const name = title.textContent
    title.setAttribute('aria-label', name)
    // The untyped suffix reserves the full title width and carries a single cursor.
    const remaining = document.createElement('span')
    remaining.className = 'titleRemainder'
    remaining.textContent = name
    title.replaceChildren(document.createTextNode(''), remaining)
}

function setTitleVisible(title, visible) {
    clearInterval(titleTimers.get(title))
    titleTimers.delete(title)
    title.classList.toggle('isTyping', visible)

    const name = title.getAttribute('aria-label')
    const typed = title.firstChild
    const remaining = title.lastElementChild
    typed.data = ''
    remaining.textContent = name
    if (!visible || !motionAllowed.matches) return

    let index = 0
    const timer = setInterval(() => {
        index++
        typed.data = name.slice(0, index)
        remaining.textContent = name.slice(index)
        if (index === name.length) {
            clearInterval(timer)
            titleTimers.delete(title)
        }
    }, 95)
    titleTimers.set(title, timer)
}

if ('IntersectionObserver' in window) {
    const titleObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.intersectionRatio >= 0.75 && !entry.target.classList.contains('isTyping')) {
                setTitleVisible(entry.target, true)
            } else if (!entry.isIntersecting) {
                setTitleVisible(entry.target, false)
            }
        })
    }, { rootMargin: `-${header.offsetHeight}px 0px 0px`, threshold: [0, 0.75] })

    document.querySelectorAll('.sectionTitle').forEach(title => {
        prepareTitle(title)
        titleObserver.observe(title)
    })

    motionAllowed.addEventListener('change', () => {
        document.querySelectorAll('.sectionTitle.isTyping').forEach(title => setTitleVisible(title, true))
    })
}

function updateActiveLink() {
    let currentSection = sections[0].id
    const marker = window.scrollY + header.offsetHeight + 1

    sections.forEach(section => {
        if (section.offsetTop <= marker) currentSection = section.id
    })
    if (window.scrollY + document.documentElement.clientHeight >= document.documentElement.scrollHeight - 1) {
        currentSection = sections[sections.length - 1].id
    }

    navLink.forEach(link => {
        link.classList.toggle('active', link.hash === '#' + currentSection)
    })
}

window.addEventListener('scroll', updateActiveLink, { passive: true })
window.addEventListener('pageshow', updateActiveLink)

let lastSnapWheelTime = -Infinity
let lastSnapDirection = 0

window.addEventListener('wheel', event => {
    if (!motionAllowed.matches || event.ctrlKey || event.defaultPrevented || !event.cancelable ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX) || document.querySelector('#navMenu.show')) return

    const direction = Math.sign(event.deltaY)
    const time = performance.now()
    if (direction === lastSnapDirection && time - lastSnapWheelTime < 160) {
        // Keep the tail of one trackpad gesture from interrupting its snap.
        event.preventDefault()
        lastSnapWheelTime = time
        return
    }

    const viewport = document.documentElement
    const maxScroll = viewport.scrollHeight - viewport.clientHeight
    const headerHeight = header.offsetHeight
    const y = window.scrollY
    const sectionStart = area => Math.min(maxScroll, Math.max(0, area.offsetTop - headerHeight))

    for (let i = 1; i < scrollAreas.length; i++) {
        const previous = scrollAreas[i - 1]
        // Leave the interior of a tall section to the browser's native scrolling.
        const previousEnd = Math.max(sectionStart(previous),
            previous.offsetTop + previous.offsetHeight - viewport.clientHeight)
        const nextStart = sectionStart(scrollAreas[i])
        const atBoundary = direction > 0
            ? y >= previousEnd - 1 && y < nextStart - 1
            : y > previousEnd + 1 && y <= nextStart + 1

        if (atBoundary) {
            event.preventDefault()
            lastSnapWheelTime = time
            lastSnapDirection = direction
            window.scrollTo({ top: direction > 0 ? nextStart : previousEnd, behavior: 'smooth' })
            return
        }
    }
}, { passive: false })

navLink.forEach(n => n.addEventListener('click', function() {
    const visibleTitle = document.querySelector(this.hash + ' .sectionTitle.isTyping')
    if (visibleTitle) setTitleVisible(visibleTitle, true)

    navLink.forEach(n => n.classList.remove('active'))
    this.classList.add('active')

    const navMenu = document.getElementById('navMenu')
    navMenu.classList.remove('show')
}))

document.querySelector('.button[href="#contact"]').addEventListener('click', function(e) {
    e.preventDefault()
    document.querySelector('#contact').scrollIntoView()
})
