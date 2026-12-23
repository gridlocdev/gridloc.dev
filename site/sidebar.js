// Moves a highlight in the sidebar to the projects you're looking at.
// The page works the same without this script, just with no highlight.

const MIN_VISIBLE = 0.6; // How much of a card must be on screen to count, from 0 to 1
const FOCUS = 0.25; // How far down the screen you're assumed to be looking, from 0 to 1
const JUMP_ENDS_AFTER = 10; // Pixels of scrolling before a clicked project stops being the only one highlighted

const nav = document.querySelector('.project-nav');
const highlight = document.createElement('span');
highlight.className = 'project-nav-highlight';
nav.append(highlight);

const projects = [...nav.querySelectorAll('li a')].map((link) => ({
	link,
	card: document.getElementById(link.hash.slice(1)),
}));

// Where the page was right after jumping to a project, or null once you scroll away from there
let jumpScrollY = null;

// The share of the card's height that is on screen, from 0 to 1
function visibleShare(card) {
	const { top, bottom, height } = card.getBoundingClientRect();
	const visible = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
	return Math.max(visible, 0) / height;
}

// How far down the screen to look for the current row, in pixels. The last rows can't scroll up
// to the usual spot, so near the end of the page it moves down to the bottom of the screen.
function focusLine() {
	const leftToScroll = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
	return Math.max(window.innerHeight * FOCUS, window.innerHeight - 2 * leftToScroll);
}

// The row of projects you're looking at: of the rows in view, the one nearest the focus line
function projectsInView() {
	const inView = projects.filter(({ card }) => visibleShare(card) >= MIN_VISIBLE);
	if (inView.length === 0) return [];

	// A card you just jumped to wins over the others in its row, until you scroll
	if (jumpScrollY !== null && Math.abs(window.scrollY - jumpScrollY) > JUMP_ENDS_AFTER) jumpScrollY = null;
	if (jumpScrollY !== null) {
		const jumpedTo = inView.find(({ card }) => card.matches(':target'));
		if (jumpedTo) return [jumpedTo];
	}

	const line = focusLine();
	const top = ({ card }) => Math.round(card.getBoundingClientRect().top);
	const distance = ({ card }) => {
		const box = card.getBoundingClientRect();
		return Math.abs((box.top + box.bottom) / 2 - line);
	};
	const nearest = inView.reduce((best, project) => (distance(project) < distance(best) ? project : best));
	return inView.filter((project) => top(project) === top(nearest));
}

// Scroll the list, but never the page, when the highlight is outside it
function keepInList(top, bottom) {
	if (top < nav.scrollTop) nav.scrollTo({ top });
	else if (bottom > nav.scrollTop + nav.clientHeight) nav.scrollTo({ top: bottom - nav.clientHeight });
}

function update() {
	const current = projectsInView();
	if (current.length === 0) return; // Between rows, leave the highlight where it was

	const top = current[0].link.offsetTop;
	const last = current[current.length - 1].link;
	const bottom = last.offsetTop + last.offsetHeight;

	highlight.style.transform = `translateY(${top}px)`;
	highlight.style.height = `${bottom - top}px`;
	if (!highlight.classList.contains('is-placed')) {
		highlight.getBoundingClientRect(); // Apply the first position now, so it fades in there instead of sliding down
		highlight.classList.add('is-placed');
	}
	keepInList(top, bottom);
}

// Update at most once per frame
let frame = 0;
function scheduleUpdate() {
	cancelAnimationFrame(frame);
	frame = requestAnimationFrame(update);
}

// Wait a frame, so that the browser has finished jumping
function rememberJump() {
	requestAnimationFrame(() => {
		jumpScrollY = window.scrollY;
		update();
	});
}

window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('hashchange', rememberJump);
window.addEventListener('load', rememberJump);
nav.addEventListener('click', (event) => {
	if (event.target.closest('a')) rememberJump(); // Clicking the same project again doesn't change the hash
});
