// Moves a highlight in the sidebar to the projects you're looking at.
// The page works the same without this script, just with no highlight.

const MAX_HIGHLIGHTED = 3;
const MIN_VISIBLE = 0.6; // How much of a card must be on screen to count, from 0 to 1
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

// The projects most in view, in page order. They're always next to each other in
// the same list, so that one highlight can cover them.
function projectsInView() {
	const measured = projects.map((project) => ({ ...project, share: visibleShare(project.card) }));
	const isInView = (project) => project?.share >= MIN_VISIBLE;

	// A card you just jumped to wins over the others in its row, until you scroll
	if (jumpScrollY !== null && Math.abs(window.scrollY - jumpScrollY) > JUMP_ENDS_AFTER) jumpScrollY = null;
	if (jumpScrollY !== null) {
		const jumpedTo = measured.find(({ card }) => card.matches(':target'));
		if (isInView(jumpedTo)) return [jumpedTo];
	}

	const mostVisible = Math.max(...measured.map(({ share }) => share));
	let start = measured.findIndex(({ share }) => share === mostVisible);
	if (!isInView(measured[start])) return [];
	let end = start;

	// Grow from the most visible card towards whichever neighbour is more visible
	const list = measured[start].link.closest('ul');
	const canAdd = (project) => isInView(project) && project.link.closest('ul') === list;
	while (end - start + 1 < MAX_HIGHLIGHTED) {
		const before = measured[start - 1];
		const after = measured[end + 1];
		if (canAdd(after) && !(canAdd(before) && before.share > after.share)) end++;
		else if (canAdd(before)) start--;
		else break;
	}
	return measured.slice(start, end + 1);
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
