// Central blog data. Both the Blog list page and the BlogPost detail page read from here.
// The posts live in ./cms/blogs.json, which the admin panel (tescostructures.com/admin)
// writes when you publish. You can still edit that file by hand.
//
// Tensile blogs use TWO images:
//   image      -> the OUTER thumbnail shown on the /blog listing card
//   innerImage -> the INNER banner shown on the individual /blog/<slug> detail page
// `slug` makes a post open its own detail page (card becomes clickable, no "Read More").
// `html` is the article body rendered on the detail page.
import posts from './cms/blogs.json';

export const blogPosts = posts;

export const getPostBySlug = (slug) => blogPosts.find((p) => p.slug === slug);
