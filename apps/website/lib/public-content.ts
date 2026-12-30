export const contact={email:"digiriseindia@gmail.com",instagram:"https://www.instagram.com/digiriseindia/",canonical:"https://digiriseindia.tech"} as const;
export const navigation=[["Services","#solutions"],["Work","#showcase"],["About","#about"],["Resources","/blog/"],["Pricing","/pricing/"]] as const;
export const services=[
  {
    "id": "meta-ads",
    "name": "Meta Ads Management"
  },
  {
    "id": "seo",
    "name": "SEO & Google Ranking"
  },
  {
    "id": "web-design",
    "name": "Website Design & Development"
  },
  {
    "id": "brand-identity",
    "name": "Brand Identity Design"
  },
  {
    "id": "lead-gen",
    "name": "Lead Generation"
  },
  {
    "id": "google-ads",
    "name": "Google Ads Management"
  },
  {
    "id": "whatsapp-marketing",
    "name": "WhatsApp Marketing"
  },
  {
    "id": "instagram-growth",
    "name": "Instagram Growth"
  },
  {
    "id": "ai-automation",
    "name": "AI Automation"
  },
  {
    "id": "ecommerce",
    "name": "E-commerce Solutions"
  },
  {
    "id": "content-creation",
    "name": "Content Creation"
  },
  {
    "id": "personal-branding",
    "name": "Personal Branding"
  }
] as const;
export const wings=[
  {
    "title": "Digital",
    "icon": "design_services",
    "body": "Digital marketing, search, advertising and brand strategy.",
    "accent": "nexto-tile-accent-pink",
    "ids": [
      "meta-ads",
      "seo",
      "brand-identity",
      "lead-gen",
      "google-ads",
      "whatsapp-marketing",
      "instagram-growth",
      "personal-branding"
    ],
    "meta": "Explore digital",
    "href": "#wing-digital"
  },
  {
    "title": "Technology",
    "icon": "deployed_code",
    "body": "Website design, development and e-commerce solutions.",
    "accent": "nexto-tile-accent-purple",
    "ids": [
      "web-design",
      "ecommerce"
    ],
    "meta": "Explore technology",
    "href": "#wing-technology"
  },
  {
    "title": "Automation",
    "icon": "hub",
    "body": "Discuss chatbots, content pipelines and workflow automation.",
    "accent": "nexto-tile-accent-blue",
    "ids": [
      "ai-automation"
    ],
    "meta": "Explore automation",
    "href": "#wing-automation"
  },
  {
    "title": "Intelligence",
    "icon": "insights",
    "body": "Explore marketing utilities and discuss analysis requirements.",
    "accent": "nexto-tile-accent-green",
    "ids": [],
    "meta": "Explore intelligence",
    "href": "/tools/"
  },
  {
    "title": "Media",
    "icon": "draw",
    "body": "Graphics, video, captions and editorial content creation.",
    "accent": "nexto-tile-accent-pink",
    "ids": [
      "content-creation"
    ],
    "meta": "Explore media",
    "href": "#wing-media"
  },
  {
    "title": "Partners",
    "icon": "handshake",
    "body": "Explore the existing DigiRise Growth Partner Program.",
    "accent": "nexto-tile-accent-purple",
    "ids": [],
    "meta": "Explore partners",
    "href": "/growth-partner-program/"
  }
] as const;
export const cases=[
  {
    "title": "TradeScribe",
    "href": "/case-studies/tradescribe/",
    "tags": [
      "product"
    ],
    "bg": "linear-gradient(135deg,#FFE9D6 0%,#F7B2FB 60%,#786EF1 100%)",
    "tall": true,
    "image": "/assets/projects/proj-3.webp"
  },
  {
    "title": "Kirtilals",
    "href": "/case-studies/kirtilals/",
    "tags": [
      "jewelry"
    ],
    "bg": "linear-gradient(135deg,#DDF3FF 0%,#5588FB 100%)",
    "tall": false,
    "image": "/assets/projects/proj-2.webp"
  },
  {
    "title": "LAL Sweets",
    "href": "/case-studies/lal-sweets/",
    "tags": [
      "food"
    ],
    "bg": "linear-gradient(135deg,#FFF1B6 0%,#FF9A5E 100%)",
    "tall": false,
    "image": "/assets/projects/proj-lalsweets.webp"
  },
  {
    "title": "Farm Fresh Co.",
    "href": "/case-studies/farm-fresh/",
    "tags": [
      "case study"
    ],
    "bg": "linear-gradient(135deg,#DDF3FF 0%,#5588FB 100%)",
    "tall": false,
    "image": "/assets/projects/proj-5.webp"
  },
  {
    "title": "Murzban",
    "href": "https://murzban.in/",
    "tags": [
      "fashion"
    ],
    "bg": "linear-gradient(135deg,#182c42,#405367)",
    "tall": false,
    "image": "/assets/projects/proj-4.webp"
  }
] as const;
export type InquiryIntent={serviceId?:typeof services[number]["id"];subject:string;message?:string};
export function inquiryHref(intent:InquiryIntent){const service=services.find(s=>s.id===intent.serviceId);return "mailto:"+contact.email+"?subject="+encodeURIComponent(service?service.name+" — "+intent.subject:intent.subject)+(intent.message?"&body="+encodeURIComponent(intent.message):"");}
