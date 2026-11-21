// Home page behaviour: mount the 3D hall with the content it needs.
// Photo URLs come from the hidden <img> tags in the page, so the HTML owns its assets.
import { mountWorld } from '../scenes/world';
import { papers } from '../data/site';
const src = (id: string) => (document.getElementById(id) as HTMLImageElement).src;
mountWorld({ papers, media: { podium: src('m-podium'), icse: src('m-icse'), banner: src('m-banner') } });
