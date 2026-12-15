// Single place for personal details. Empty strings hide the related link.
export const site = {
  name: "Tushar Hudkar",
  role: "Senior Product Designer & UX Lead", // the LinkedIn headline
  openTo: ["Lead Product Designer", "Senior Product Designer", "UX Lead"], // roles I'm looking for (hero + footer)
  email: "tusharhudkar5@gmail.com",
  phone: "+91 9560855095",
  linkedin: "https://www.linkedin.com/in/tushar-hudkar",
  medium: "https://medium.com/@hudkar_tushar",
  resume: "https://drive.google.com/file/d/1i9VTg8TZK0TjsCqGIQFrsYll9ncTWJ8m/view?usp=sharing",
  url: "https://tusharhudkar.vercel.app",
  // The resume summary's first sentence: Google shows about 155 characters.
  description:
    "Senior Product Designer and UX lead with 10+ years shaping AI-powered B2B SaaS, e-commerce and consumer products for web and mobile.",
};

// No "Work" link: the work starts right under the homepage hero, and the name in the header goes home. Case studies
// sit far down the homepage (after the project stages), so they get a link: it scrolls there, from any page.
export const nav = [
  { href: "/#case-studies", label: "Case studies" },
  { href: "/about", label: "About" },
];

export const companies = [
  { name: "Dresma", logo: "/logos/dresma.png", width: 634, height: 200 },
  { name: "Angara", logo: "/logos/angara.png", width: 860, height: 114, size: "h-4" },
  { name: "Codvo.ai", logo: "/logos/codvo.png", width: 397, height: 56, size: "h-4" },
  { name: "Onething Design", logo: "/logos/onething.png", width: 816, height: 129 },
];
