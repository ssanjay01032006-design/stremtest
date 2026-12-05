import {
  User,
  Category,
  Course,
  Module,
  Lesson,
  Enrollment,
  Order,
  Payment,
  Review,
  AcademySettings,
  BakeryProduct,
  BakeryOrder,
  ProductTrackingStatus
} from '../types';

// Predefined Demo Credentials
export const DEMO_ADMIN = {
  email: 'admin@strem.demo',
  password: 'Admin@12345',
  role: 'admin' as const
};

export const DEMO_STUDENT = {
  email: 'student@strem.demo',
  password: 'Student@12345',
  role: 'student' as const
};

const STORAGE_KEYS = {
  USERS: 'strem_users',
  CATEGORIES: 'strem_categories',
  COURSES: 'strem_courses',
  MODULES: 'strem_modules',
  ENROLLMENTS: 'strem_enrollments',
  ORDERS: 'strem_orders',
  PAYMENTS: 'strem_payments',
  REVIEWS: 'strem_reviews',
  SETTINGS: 'strem_settings',
  SESSION: 'strem_session',
  BAKERY_PRODUCTS: 'strem_bakery_products',
  BAKERY_ORDERS: 'strem_bakery_orders'
};

// Seed Categories
const initialCategories: Category[] = [
  {
    id: 'cat-1',
    name: 'Cake Baking',
    slug: 'cake-baking',
    description: 'Master sponge science, moisture retention, crumb structure, and temperature control.',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    status: 'active',
    courseCount: 3,
    createdAt: '2026-01-10T10:00:00Z',
    updatedAt: '2026-01-10T10:00:00Z'
  },
  {
    id: 'cat-2',
    name: 'Cake Decorating',
    slug: 'cake-decorating',
    description: 'Piping mastery, palette knife floral textures, smooth buttercream finishes, and rosettes.',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    status: 'active',
    courseCount: 4,
    createdAt: '2026-01-11T10:00:00Z',
    updatedAt: '2026-01-11T10:00:00Z'
  },
  {
    id: 'cat-3',
    name: 'Fondant Art',
    slug: 'fondant-art',
    description: 'Sculpting, sharp edge finishing, sugar flowers, and tiered cake architecture.',
    image: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80',
    status: 'active',
    courseCount: 2,
    createdAt: '2026-01-12T10:00:00Z',
    updatedAt: '2026-01-12T10:00:00Z'
  },
  {
    id: 'cat-4',
    name: 'Chocolate Techniques',
    slug: 'chocolate-techniques',
    description: 'Tempering, drip consistency, mirror glazes, chocolate curls, and rich ganache alchemy.',
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
    status: 'active',
    courseCount: 2,
    createdAt: '2026-01-13T10:00:00Z',
    updatedAt: '2026-01-13T10:00:00Z'
  },
  {
    id: 'cat-5',
    name: 'Cupcakes & Mini Desserts',
    slug: 'cupcakes-and-desserts',
    description: 'Petite treats, filled centers, Swiss meringue swirls, and display aesthetics.',
    image: 'https://images.unsplash.com/photo-1587668178277-295251f900ce?auto=format&fit=crop&w=800&q=80',
    status: 'active',
    courseCount: 2,
    createdAt: '2026-01-14T10:00:00Z',
    updatedAt: '2026-01-14T10:00:00Z'
  },
  {
    id: 'cat-6',
    name: 'Modern Celebration Cakes',
    slug: 'celebration-cakes',
    description: 'High-end birthday, baby shower, and wedding centerpiece designs with modern artistic flair.',
    image: 'https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=800&q=80',
    status: 'active',
    courseCount: 3,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-01-15T10:00:00Z'
  }
];

// Modules for course-1 (Buttercream Decoration Masterclass as described in prompt)
const course1Modules: Module[] = [
  {
    id: 'mod-1-1',
    courseId: 'course-1',
    title: 'Module 1: Tools and Preparation',
    description: 'Get familiar with professional equipment, temperature control, and base preparation.',
    order: 1,
    lessons: [
      {
        id: 'les-1-1-1',
        moduleId: 'mod-1-1',
        title: 'Lesson 1: Understanding Piping Tools & Nozzles',
        description: 'Explore Russian piping tips, star nozzles, flower nails, and reusable silicone bags.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        duration: '14:20',
        durationSeconds: 860,
        isPreview: true,
        status: 'published',
        order: 1,
        resources: [
          { id: 'res-1', title: 'Piping Tip Guide & Chart (PDF)', type: 'pdf', size: '2.4 MB', url: '#' },
          { id: 'res-2', title: 'Tool Sourcing Checklist', type: 'recipe', size: '1.1 MB', url: '#' }
        ]
      },
      {
        id: 'les-1-1-2',
        moduleId: 'mod-1-1',
        title: 'Lesson 2: Preparing Silky Swiss Meringue Buttercream',
        description: 'The golden ratio of egg whites, sugar, and European butter for a smooth, stable frosting.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
        duration: '18:45',
        durationSeconds: 1125,
        isPreview: false,
        status: 'published',
        order: 2,
        resources: [
          { id: 'res-3', title: 'Master Buttercream Formula & Scale Calculator', type: 'recipe', size: '850 KB', url: '#' }
        ]
      },
      {
        id: 'les-1-1-3',
        moduleId: 'mod-1-1',
        title: 'Lesson 3: Choosing the Right Consistency & Color Theory',
        description: 'Stiff vs medium vs soft piping textures, and formulating muted dusty rose and blush tones.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
        duration: '16:10',
        durationSeconds: 970,
        isPreview: false,
        status: 'published',
        order: 3
      }
    ]
  },
  {
    id: 'mod-1-2',
    courseId: 'course-1',
    title: 'Module 2: Essential Techniques',
    description: 'Learn foundational piping movements, petal angles, and continuous borders.',
    order: 2,
    lessons: [
      {
        id: 'les-1-2-1',
        moduleId: 'mod-1-2',
        title: 'Lesson 1: Basic Piping Techniques & Hand Posture',
        description: 'Master wrist pressure, rotation speed on the turntable, and sharp tail cut-offs.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        duration: '21:30',
        durationSeconds: 1290,
        isPreview: false,
        status: 'published',
        order: 1
      },
      {
        id: 'les-1-2-2',
        moduleId: 'mod-1-2',
        title: 'Lesson 2: Creating Dimensional Rosettes & Ruffles',
        description: 'Piping open star rosettes, overlapping petals, and delicate buttercream fabric ruffles.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
        duration: '19:15',
        durationSeconds: 1155,
        isPreview: false,
        status: 'published',
        order: 2
      },
      {
        id: 'les-1-2-3',
        moduleId: 'mod-1-2',
        title: 'Lesson 3: Borders, Shells, and Base Finishing',
        description: 'Clean border transitions that ground your cake design and eliminate visible gaps.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        duration: '15:40',
        durationSeconds: 940,
        isPreview: false,
        status: 'published',
        order: 3
      }
    ]
  },
  {
    id: 'mod-1-3',
    courseId: 'course-1',
    title: 'Module 3: Professional Finishing',
    description: 'Achieve razor-sharp cake edges, flawless tier assembly, and photogenic presentation.',
    order: 3,
    lessons: [
      {
        id: 'les-1-3-1',
        moduleId: 'mod-1-3',
        title: 'Lesson 1: Layering, Crumb Coating & Acrylic Disk Smoothing',
        description: 'Learn the secret method used by high-end luxury bakeries for 90-degree crisp corners.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
        duration: '24:05',
        durationSeconds: 1445,
        isPreview: false,
        status: 'published',
        order: 1
      },
      {
        id: 'les-1-3-2',
        moduleId: 'mod-1-3',
        title: 'Lesson 2: Combining Floral Decorations with Fresh Berries',
        description: 'Food-safe floral arrangement, stem sealing, and strawberry placement composition.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
        duration: '17:50',
        durationSeconds: 1070,
        isPreview: false,
        status: 'published',
        order: 2
      },
      {
        id: 'les-1-3-3',
        moduleId: 'mod-1-3',
        title: 'Lesson 3: Final Cake Presentation, Photography & Storage',
        description: 'Chilling, transportation guidelines, cutting etiquette, and styling for client delivery.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        duration: '12:30',
        durationSeconds: 750,
        isPreview: false,
        status: 'published',
        order: 3
      }
    ]
  }
];

// Modules for course-2
const course2Modules: Module[] = [
  {
    id: 'mod-2-1',
    courseId: 'course-2',
    title: 'Module 1: Sponge Chemistry & Flour Types',
    description: 'Understanding gluten development, fat percentages, and leavening agents.',
    order: 1,
    lessons: [
      {
        id: 'les-2-1-1',
        moduleId: 'mod-2-1',
        title: 'Lesson 1: Flour Proteins & Starch Gelatinization',
        description: 'Why cake flour yields delicate crumb structures that never sink.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        duration: '16:00',
        durationSeconds: 960,
        isPreview: true,
        status: 'published',
        order: 1
      },
      {
        id: 'les-2-1-2',
        moduleId: 'mod-2-1',
        title: 'Lesson 2: The Reverse Creaming Method',
        description: 'The fail-safe technique for ultra-velvety, flat-top cake layers without doming.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
        duration: '22:15',
        durationSeconds: 1335,
        isPreview: false,
        status: 'published',
        order: 2
      }
    ]
  },
  {
    id: 'mod-2-2',
    courseId: 'course-2',
    title: 'Module 2: Syrups, Fillings & Moist Assembly',
    description: 'Simple syrups, fruit curds, and structural stability.',
    order: 2,
    lessons: [
      {
        id: 'les-2-2-1',
        moduleId: 'mod-2-2',
        title: 'Lesson 1: Infused Syrups & Moisture Retention',
        description: 'How to soak sponges without turning them soggy or mushy.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
        duration: '15:20',
        durationSeconds: 920,
        isPreview: false,
        status: 'published',
        order: 1
      }
    ]
  }
];

// Modules for course-3
const course3Modules: Module[] = [
  {
    id: 'mod-3-1',
    courseId: 'course-3',
    title: 'Module 1: Wafer Paper Architecture & Sails',
    description: 'Learn moisture treatment, shaping, and structural anchoring for gravity-defying sails.',
    order: 1,
    lessons: [
      {
        id: 'les-3-1-1',
        moduleId: 'mod-3-1',
        title: 'Conditioning Wafer Paper & Botanical Steaming',
        description: 'How to hydrate Grade AD wafer paper to achieve flexible fabric-like drape.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
        duration: '18:15',
        durationSeconds: 1095,
        isPreview: true,
        status: 'published',
        order: 1
      },
      {
        id: 'les-3-1-2',
        moduleId: 'mod-3-1',
        title: 'Fabricating Translucent Sails & Floating Butterflies',
        description: 'Pinching, pleating, wire-mounting, and airbrushing subtle pastel tints.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        duration: '22:40',
        durationSeconds: 1360,
        isPreview: false,
        status: 'published',
        order: 2
      }
    ]
  },
  {
    id: 'mod-3-2',
    courseId: 'course-3',
    title: 'Module 2: 24k Edible Gold Leaf & Palette Art',
    description: 'Adhering delicate precious metal leaf and painting contemporary textured strokes.',
    order: 2,
    lessons: [
      {
        id: 'les-3-2-1',
        moduleId: 'mod-3-2',
        title: 'Surface Adhesion Chemistry & Leaf Placement',
        description: 'Technique to transfer real gold foil without static tearing or dull fingerprints.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
        duration: '14:30',
        durationSeconds: 870,
        isPreview: false,
        status: 'published',
        order: 1
      },
      {
        id: 'les-3-2-2',
        moduleId: 'mod-3-2',
        title: 'Abstract Palette Knife Floral Impressions',
        description: 'Sculpting heavy-body buttercream petal textures directly onto chilled cakes.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        duration: '25:10',
        durationSeconds: 1510,
        isPreview: false,
        status: 'published',
        order: 2
      }
    ]
  }
];

// Modules for course-4
const course4Modules: Module[] = [
  {
    id: 'mod-4-1',
    courseId: 'course-4',
    title: 'Module 1: Cocoa Science & Ganache Formulation',
    description: 'Understanding chocolate crystallization, fat curves, and emulsion stability.',
    order: 1,
    lessons: [
      {
        id: 'les-4-1-1',
        moduleId: 'mod-4-1',
        title: 'Couverture Percentages & Emulsion Ratios',
        description: 'Why 70% dark chocolate behaves differently and how to prevent split ganache.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        duration: '19:40',
        durationSeconds: 1180,
        isPreview: true,
        status: 'published',
        order: 1
      },
      {
        id: 'les-4-1-2',
        moduleId: 'mod-4-1',
        title: 'Mirror Glaze Pouring at Precise Viscosity',
        description: 'Reaching bubble-free reflection with gelatin bloom and immersion blender technique.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
        duration: '23:15',
        durationSeconds: 1395,
        isPreview: false,
        status: 'published',
        order: 2
      }
    ]
  },
  {
    id: 'mod-4-2',
    courseId: 'course-4',
    title: 'Module 2: Architectural Chocolate Accents',
    description: 'Crafting curls, collars, tempered geometric shards, and velvet spray coats.',
    order: 2,
    lessons: [
      {
        id: 'les-4-2-1',
        moduleId: 'mod-4-2',
        title: 'Acetate Collar Draping & Tempered Curls',
        description: 'Seeding method for dark chocolate to ensure glossy snap and release from plastic.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
        duration: '20:00',
        durationSeconds: 1200,
        isPreview: false,
        status: 'published',
        order: 1
      }
    ]
  }
];

// Modules for course-5
const course5Modules: Module[] = [
  {
    id: 'mod-5-1',
    courseId: 'course-5',
    title: 'Module 1: Sponge Chemistry & Center Injections',
    description: 'Baking dome-free delicate cupcakes and infusing artisanal curds.',
    order: 1,
    lessons: [
      {
        id: 'les-5-1-1',
        moduleId: 'mod-5-1',
        title: 'Baking Flat Tops Without Liner Peeling',
        description: 'The science behind oven humidity, butter emulsion, and liner adhesion.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        duration: '15:20',
        durationSeconds: 920,
        isPreview: true,
        status: 'published',
        order: 1
      },
      {
        id: 'les-5-1-2',
        moduleId: 'mod-5-1',
        title: 'Salted Caramel & Passionfruit Curd Core Injection',
        description: 'Using corer cylinders and squeeze bottles to fill moist sponge centers evenly.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
        duration: '16:50',
        durationSeconds: 1010,
        isPreview: false,
        status: 'published',
        order: 2
      }
    ]
  },
  {
    id: 'mod-5-2',
    courseId: 'course-5',
    title: 'Module 2: Boutique Frosting Swirls & Torch Art',
    description: 'Swiss meringue high towers, dual-tone striping, and caramelized finishes.',
    order: 2,
    lessons: [
      {
        id: 'les-5-2-1',
        moduleId: 'mod-5-2',
        title: 'High-Gloss Meringue Swirls & Culinary Torch Caramelization',
        description: 'Piping tall Parisian bakery swirls and applying golden torch highlights.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
        duration: '18:10',
        durationSeconds: 1090,
        isPreview: false,
        status: 'published',
        order: 1
      }
    ]
  }
];

// Modules for course-6
const course6Modules: Module[] = [
  {
    id: 'mod-6-1',
    courseId: 'course-6',
    title: 'Module 1: Pliable Sugarpaste Handling & Sharp Edges',
    description: 'Conditioning fondant for humid climates and sharp 90-degree corner draping.',
    order: 1,
    lessons: [
      {
        id: 'les-6-1-1',
        moduleId: 'mod-6-1',
        title: 'Sugarpaste Conditioning for Humidity Resistance',
        description: 'Kneading Tylose CMC powder, rolling thickness control, and preventing tearing.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4',
        duration: '21:00',
        durationSeconds: 1260,
        isPreview: true,
        status: 'published',
        order: 1
      },
      {
        id: 'les-6-1-2',
        moduleId: 'mod-6-1',
        title: 'The Upside-Down Pan Smoothing Method',
        description: 'How to achieve razor-sharp edges and eliminate rounded shoulders on tall tiers.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        duration: '24:30',
        durationSeconds: 1470,
        isPreview: false,
        status: 'published',
        order: 2
      }
    ]
  },
  {
    id: 'mod-6-2',
    courseId: 'course-6',
    title: 'Module 2: Sugar Peony Floristry & Veining',
    description: 'Crafting lifelike botanically accurate sugar blooms, wired petals, and dusting.',
    order: 2,
    lessons: [
      {
        id: 'les-6-2-1',
        moduleId: 'mod-6-2',
        title: 'Wire Cutting, Silicone Veining & Petal Ruffling',
        description: 'Thinning petal edges with ball tools to create delicate translucent ruffles.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
        duration: '27:15',
        durationSeconds: 1635,
        isPreview: false,
        status: 'published',
        order: 1
      },
      {
        id: 'les-6-2-2',
        moduleId: 'mod-6-2',
        title: 'Steaming & Dusting Botanical Luster Gradients',
        description: 'Blending soft plum and dusty rose petal dusts for true botanic realism.',
        videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        duration: '18:40',
        durationSeconds: 1120,
        isPreview: false,
        status: 'published',
        order: 2
      }
    ]
  }
];

// Seed Courses
const initialCourses: Course[] = [
  {
    id: 'course-1',
    title: 'Buttercream Decoration Masterclass',
    slug: 'buttercream-decoration-masterclass',
    shortDescription: 'Master the art of silky Swiss meringue buttercream, crisp palette knife textures, and breathtaking floral rosettes.',
    description: 'Step inside the professional studio of Strem to elevate your cake decorating from amateur to artisanal luxury. In this masterclass, you will learn the exact chemistry of fail-safe Swiss meringue buttercream, understand nozzle dynamics, construct flawless smooth side walls with acrylic disks, and pipe romantic floral rosettes inspired by classic Parisian patisseries.',
    thumbnail: '/images/hero-cake.png', // The stunning reference cake image
    previewMedia: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    categoryId: 'cat-2',
    categoryName: 'Cake Decorating',
    instructorId: 'inst-1',
    instructorName: 'Chef Anisha Arthur',
    instructorAvatar: '/images/chef-anisha.jpg',
    instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem with over 10 years of bespoke artisanal pastry experience.',
    skillLevel: 'All Levels',
    learningOutcomes: [
      'Master the Swiss meringue buttercream formula for all weather climates',
      'Achieve razor-sharp 90-degree cake edges using acrylic disks and bench scrapers',
      'Pipe intricate rosettes, dimensional petals, and delicate borders effortlessly',
      'Harmonize delicate botanical color palettes using professional gel color theory',
      'Safely assemble, transport, and photograph multi-tiered celebration cakes'
    ],
    prerequisites: [
      'Basic enthusiasm for baking and cake art',
      'No advanced professional equipment required to begin'
    ],
    equipmentNeeded: [
      'Rotating cake turntable',
      'Offset spatula & metal bench scraper',
      'Piping bags and star tip nozzles (#1M, #2D)',
      'Stand mixer or electric hand whisk',
      'Cake board & 8-inch chilled cake layers'
    ],
    price: 1, // ₹1 test price
    originalPrice: 1499,
    status: 'published',
    featured: true,
    totalDuration: '2h 45m',
    moduleCount: 3,
    lessonCount: 9,
    rating: 4.95,
    reviewCount: 142,
    createdAt: '2026-01-10T10:00:00Z',
    updatedAt: '2026-02-15T14:30:00Z',
    modules: course1Modules
  },
  {
    id: 'course-2',
    title: 'Classic Cake Baking & Sponge Perfection',
    slug: 'classic-cake-baking-sponge-perfection',
    shortDescription: 'Understand the science of moisture, crumb structure, oven heat distribution, and fool-proof sponge recipes.',
    description: 'Transform your baking from guesswork into consistent, bakery-quality mastery. Discover why cakes sink, dome, or dry out, and learn how temperature, flour protein, and emulsion methods dictate the final texture of vanilla, chocolate, red velvet, and chiffon cakes.',
    thumbnail: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    previewMedia: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
    categoryId: 'cat-1',
    categoryName: 'Cake Baking',
    instructorId: 'inst-1',
    instructorName: 'Chef Anisha Arthur',
    instructorAvatar: '/images/chef-anisha.jpg',
    instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem with over 10 years of bespoke artisanal pastry experience.',
    skillLevel: 'Beginner',
    learningOutcomes: [
      'Understand the chemical interaction of leavening agents and flours',
      'Master reverse-creaming to achieve flat, moist layers ready for stacking',
      'Bake 4 versatile signature sponge formulas (Vanilla Bean, Rich Devil\'s Food, Lemon Chiffon, Almond Genoise)',
      'Accurately scale recipes for 6, 8, and 10-inch cake tins'
    ],
    prerequisites: [
      'Standard domestic oven and standard cake tins'
    ],
    equipmentNeeded: [
      'Digital kitchen scale',
      'Round 8-inch aluminium cake tins',
      'Parchment paper liners',
      'Oven thermometer'
    ],
    price: 1,
    originalPrice: 1299,
    status: 'published',
    featured: true,
    totalDuration: '1h 50m',
    moduleCount: 2,
    lessonCount: 3,
    rating: 4.88,
    reviewCount: 98,
    createdAt: '2026-01-12T10:00:00Z',
    updatedAt: '2026-02-10T12:00:00Z',
    modules: course2Modules
  },
  {
    id: 'course-3',
    title: 'Modern Celebration Cakes & Sugar Art',
    slug: 'modern-celebration-cakes-sugar-art',
    shortDescription: 'Design bespoke tiered cakes featuring wafer paper sails, 24k edible gold leaf, and abstract palette knife painting.',
    description: 'Bespoke event cakes require more than good baking—they require an architectural sense of balance and contemporary visual artistry. Learn how to compose delicate wafer paper sails, apply genuine edible gold accents, and craft abstract botanical impressions directly onto chilled buttercream.',
    thumbnail: 'https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=800&q=80',
    previewMedia: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    categoryId: 'cat-6',
    categoryName: 'Modern Celebration Cakes',
    instructorId: 'inst-1',
    instructorName: 'Chef Anisha Arthur',
    instructorAvatar: '/images/chef-anisha.jpg',
    instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem with over 10 years of bespoke artisanal pastry experience.',
    skillLevel: 'Intermediate',
    learningOutcomes: [
      'Construct wafer paper sails and delicate translucent butterflies',
      'Apply 24k edible gold leaf without crinkling or tearing',
      'Design modern textured buttercream stone finishes',
      'Engineer internal dowels for secure 2-tier and 3-tier delivery'
    ],
    prerequisites: [
      'Experience baking base sponge cakes and basic crumb coating'
    ],
    equipmentNeeded: [
      'Wafer paper (Grade AD / 0.3mm)',
      'Edible gold leaf sheets',
      'Food artist paint brushes',
      'Wooden and plastic dowel rods'
    ],
    price: 1,
    originalPrice: 1799,
    status: 'published',
    featured: true,
    totalDuration: '1h 20m',
    moduleCount: 2,
    lessonCount: 4,
    rating: 4.97,
    reviewCount: 84,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: '2026-02-18T16:00:00Z',
    modules: course3Modules
  },
  {
    id: 'course-4',
    title: 'Artisan Chocolate Cake & Ganache Alchemy',
    slug: 'artisan-chocolate-cake-ganache-alchemy',
    shortDescription: 'Unlock the secret to mirror glazes, drip ratios, chocolate curls, and silky dark Belgian ganache.',
    description: 'Chocolate is both the most requested cake flavor and the most temperamental to work with. Master emulsion science, formulate the perfect glossy drip that never slides off the cake board, and achieve velvet spray textures using simple household tools.',
    thumbnail: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
    previewMedia: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    categoryId: 'cat-4',
    categoryName: 'Chocolate Techniques',
    instructorId: 'inst-1',
    instructorName: 'Chef Anisha Arthur',
    instructorAvatar: '/images/chef-anisha.jpg',
    instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem with over 10 years of bespoke artisanal pastry experience.',
    skillLevel: 'Intermediate',
    learningOutcomes: [
      'Master 1:1, 2:1 and 3:1 chocolate-to-cream ratios for every climate',
      'Pour mirror glazes at precise temperatures for bubble-free shine',
      'Carve and temper chocolate collar wraps and architectural curls',
      'Balance dark 70% cocoa intensity with sea salt caramel fillings'
    ],
    prerequisites: ['Basic kitchen comfort and access to microwave or double boiler'],
    equipmentNeeded: ['Infrared digital thermometer', 'Acetate rolls', 'High-percentage couverture chocolate'],
    price: 1,
    originalPrice: 1599,
    status: 'published',
    featured: true,
    totalDuration: '1h 03m',
    moduleCount: 2,
    lessonCount: 3,
    rating: 4.92,
    reviewCount: 110,
    createdAt: '2026-01-18T10:00:00Z',
    updatedAt: '2026-02-20T10:00:00Z',
    modules: course4Modules
  },
  {
    id: 'course-5',
    title: 'French Pastry & Gourmet Cupcake Collection',
    slug: 'french-pastry-gourmet-cupcake-collection',
    shortDescription: 'Petite bakes with gourmet fillings, marshmallow frosting swirls, and delicate fruit reductions.',
    description: 'Learn how to elevate cupcakes into luxury dessert boutique staples. From French choux puffs and tartlet shells to injected salted caramel cupcakes topped with toasted meringue torch finishes.',
    thumbnail: 'https://images.unsplash.com/photo-1587668178277-295251f900ce?auto=format&fit=crop&w=800&q=80',
    previewMedia: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    categoryId: 'cat-5',
    categoryName: 'Cupcakes & Mini Desserts',
    instructorId: 'inst-1',
    instructorName: 'Chef Anisha Arthur',
    instructorAvatar: '/images/chef-anisha.jpg',
    instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem with over 10 years of bespoke artisanal pastry experience.',
    skillLevel: 'Beginner',
    learningOutcomes: [
      'Core cupcake sponge baking without greasy liner peel',
      'Curd and compote center injections with squeeze bottles',
      'Dual-tone Swiss swirl piping for high-end boutique appeal',
      'Culinary torch caramelization technique'
    ],
    prerequisites: ['No prior experience needed'],
    equipmentNeeded: ['12-cup muffin tin', 'Cupcake corer tool', 'Chef piping tips'],
    price: 1,
    originalPrice: 1199,
    status: 'published',
    featured: false,
    totalDuration: '50m',
    moduleCount: 2,
    lessonCount: 3,
    rating: 4.85,
    reviewCount: 62,
    createdAt: '2026-01-20T10:00:00Z',
    updatedAt: '2026-02-22T11:00:00Z',
    modules: course5Modules
  },
  {
    id: 'course-6',
    title: 'Fondant Art, Sculpting & Wedding Architecture',
    slug: 'fondant-art-sculpting-wedding-architecture',
    shortDescription: 'Pliable sugarpaste handling, sharp ganache undercoats, lifelike peony flowers, and seamless draping.',
    description: 'Achieve flawless fondant drape without elephant skin or tears. Learn how to hand-sculpt botanically accurate peonies with edible dust veining, construct delicate sugar lace, and secure tall wedding tiers.',
    thumbnail: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80',
    previewMedia: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    categoryId: 'cat-3',
    categoryName: 'Fondant Art',
    instructorId: 'inst-1',
    instructorName: 'Chef Anisha Arthur',
    instructorAvatar: '/images/chef-anisha.jpg',
    instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem with over 10 years of bespoke artisanal pastry experience.',
    skillLevel: 'Advanced',
    learningOutcomes: [
      'Knead and condition sugarpaste for tropical humidity tolerance',
      'Drape tall barrel tiers with the upside-down smoothing method',
      'Craft multi-petal sugar peonies with wire and floral tape',
      'Airbrush subtle gradients and shadows with edible luster dust'
    ],
    prerequisites: ['Prior experience covering cakes with ganache or firm buttercream'],
    equipmentNeeded: ['Fondant smoothers (pair)', 'Floral cutters & silicone veiners', 'Edible petal dusts'],
    price: 1,
    originalPrice: 2199,
    status: 'published',
    featured: false,
    totalDuration: '1h 31m',
    moduleCount: 2,
    lessonCount: 4,
    rating: 4.96,
    reviewCount: 75,
    createdAt: '2026-01-25T10:00:00Z',
    updatedAt: '2026-02-25T15:00:00Z',
    modules: course6Modules
  }
];

// Seed Users
const initialUsers: User[] = [
  {
    id: 'user-admin',
    name: 'Chef Anisha Arthur',
    email: DEMO_ADMIN.email,
    role: 'admin',
    avatar: '/images/chef-anisha.jpg',
    status: 'active',
    bio: 'Founder, Executive Pastry Chef & Creative Director at Strem.',
    createdAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'user-student',
    name: 'Aria Montgomery',
    email: DEMO_STUDENT.email,
    role: 'student',
    avatar: '',
    status: 'active',
    bio: 'Passionate home baker dreaming of launching a boutique bakery studio.',
    createdAt: '2026-02-01T12:00:00Z'
  },
  {
    id: 'user-3',
    name: 'David Sterling',
    email: 'david.sterling@example.com',
    role: 'student',
    avatar: '',
    status: 'active',
    bio: 'Hobbyist pastry enthusiast perfecting celebratory cakes for family.',
    createdAt: '2026-02-05T14:20:00Z'
  },
  {
    id: 'user-4',
    name: 'Sophie Moreau',
    email: 'sophie.m@example.com',
    role: 'student',
    avatar: '',
    status: 'active',
    bio: 'Catering chef expanding dessert menu offerings.',
    createdAt: '2026-02-12T09:15:00Z'
  }
];

// Seed Orders & Payments
const initialOrders: Order[] = [
  {
    id: 'ord-101',
    orderNumber: 'ORD-2026-8841',
    userId: 'user-student',
    userName: 'Aria Montgomery',
    userEmail: DEMO_STUDENT.email,
    courseId: 'course-1',
    courseTitle: 'Buttercream Decoration Masterclass',
    courseThumbnail: '/images/hero-cake.png',
    amount: 499,
    paymentStatus: 'paid',
    orderStatus: 'completed',
    createdAt: '2026-02-02T10:15:00Z'
  },
  {
    id: 'ord-102',
    orderNumber: 'ORD-2026-8842',
    userId: 'user-3',
    userName: 'David Sterling',
    userEmail: 'david.sterling@example.com',
    courseId: 'course-2',
    courseTitle: 'Classic Cake Baking & Sponge Perfection',
    courseThumbnail: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    amount: 499,
    paymentStatus: 'paid',
    orderStatus: 'completed',
    createdAt: '2026-02-06T11:30:00Z'
  },
  {
    id: 'ord-103',
    orderNumber: 'ORD-2026-8843',
    userId: 'user-4',
    userName: 'Sophie Moreau',
    userEmail: 'sophie.m@example.com',
    courseId: 'course-3',
    courseTitle: 'Modern Celebration Cakes & Sugar Art',
    courseThumbnail: 'https://images.unsplash.com/photo-1535254973040-607b474cb50d?auto=format&fit=crop&w=800&q=80',
    amount: 499,
    paymentStatus: 'paid',
    orderStatus: 'completed',
    createdAt: '2026-02-13T16:45:00Z'
  }
];

const initialPayments: Payment[] = [
  {
    id: 'pay-201',
    orderId: 'ord-101',
    orderNumber: 'ORD-2026-8841',
    userId: 'user-student',
    userName: 'Aria Montgomery',
    courseTitle: 'Buttercream Decoration Masterclass',
    amount: 499,
    provider: 'Stripe (Simulated)',
    paymentMethod: 'Credit Card',
    transactionReference: 'txn_sim_94827591823',
    status: 'successful',
    createdAt: '2026-02-02T10:15:22Z'
  },
  {
    id: 'pay-202',
    orderId: 'ord-102',
    orderNumber: 'ORD-2026-8842',
    userId: 'user-3',
    userName: 'David Sterling',
    courseTitle: 'Classic Cake Baking & Sponge Perfection',
    amount: 499,
    provider: 'Razorpay (Simulated)',
    paymentMethod: 'UPI',
    transactionReference: 'txn_sim_39105820491',
    status: 'successful',
    createdAt: '2026-02-06T11:30:45Z'
  },
  {
    id: 'pay-203',
    orderId: 'ord-103',
    orderNumber: 'ORD-2026-8843',
    userId: 'user-4',
    userName: 'Sophie Moreau',
    courseTitle: 'Modern Celebration Cakes & Sugar Art',
    amount: 499,
    provider: 'Stripe (Simulated)',
    paymentMethod: 'Debit Card',
    transactionReference: 'txn_sim_82746194726',
    status: 'successful',
    createdAt: '2026-02-13T16:46:10Z'
  }
];

// Seed Enrollment for Aria Montgomery
const initialEnrollments: Enrollment[] = [
  {
    id: 'enr-301',
    userId: 'user-student',
    courseId: 'course-1',
    orderId: 'ord-101',
    purchasedAt: '2026-02-02T10:15:00Z',
    progress: 33,
    completedLessonIds: ['les-1-1-1', 'les-1-1-2', 'les-1-1-3'],
    lastAccessedLessonId: 'les-1-2-1'
  }
];

// Seed Reviews
const initialReviews: Review[] = [];
const LEGACY_SEED_REVIEW_ID = /^rev-[1-6]\d{2}$/;

const initialSettings: AcademySettings = {
  academyName: 'Strem',
  tagline: 'Artisanal Cake Academy & Digital Masterclasses',
  supportEmail: 'info.strem@gmail.com',
  supportPhone: '+91 73974 36722 / +91 93630 36722',
  currency: 'INR',
  currencySymbol: '₹',
  defaultCoursePrice: 1,
  maintenanceMode: false
};

// Seed Bakery Products (E-Commerce Addon)
export const initialBakeryProducts: BakeryProduct[] = [
  {
    id: 'prod-1',
    name: 'Belgian Dark Chocolate Truffle Cake',
    slug: 'belgian-dark-chocolate-truffle-cake',
    category: 'Cakes',
    price: 1,
    originalPrice: 999,
    weight: '1 Kg',
    description: 'Decadent layers of moist Dutch cocoa sponge smothered in single-origin 70% Belgian chocolate ganache with roasted hazelnut crunch.',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    isEggless: true,
    featured: true,
    inStock: true,
    rating: 4.9,
    badge: 'Bestseller',
    createdAt: '2026-01-10T10:00:00Z'
  },
  {
    id: 'prod-2',
    name: 'Classic Red Velvet Cream Cheese Bloom',
    slug: 'classic-red-velvet-cream-cheese-bloom',
    category: 'Cakes',
    price: 1,
    originalPrice: 1050,
    weight: '1 Kg',
    description: 'Authentic buttermilk crimson cocoa sponge with silky whipped Philadelphia cream cheese frosting and handmade berry accents.',
    image: 'https://images.unsplash.com/photo-1616541823729-00fe0aacd32c?auto=format&fit=crop&w=800&q=80',
    isEggless: true,
    featured: true,
    inStock: true,
    rating: 5.0,
    badge: 'Chef Special',
    createdAt: '2026-01-11T10:00:00Z'
  },
  {
    id: 'prod-3',
    name: 'French Raspberry & Vanilla Entremet',
    slug: 'french-raspberry-vanilla-entremet',
    category: 'Pastries',
    price: 1,
    originalPrice: 1199,
    weight: '500g',
    description: 'Delicate Madagascar vanilla bean mousse layered with tart raspberry insert, almond joconde sponge, and glossy mirror glaze.',
    image: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80',
    isEggless: true,
    featured: true,
    inStock: true,
    rating: 4.8,
    badge: 'Luxury',
    createdAt: '2026-01-12T10:00:00Z'
  },
  {
    id: 'prod-4',
    name: 'Signature Artisan Cupcake Assortment',
    slug: 'signature-artisan-cupcake-assortment',
    category: 'Cupcakes',
    price: 1,
    originalPrice: 699,
    weight: 'Box of 6',
    description: 'Six handcrafted gourmet cupcakes: Double Belgian Chocolate, Salted Caramel Crunch, Lemon Blueberry, and Strawberry Blush.',
    image: 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80',
    isEggless: true,
    featured: true,
    inStock: true,
    rating: 4.9,
    badge: 'Fresh Today',
    createdAt: '2026-01-13T10:00:00Z'
  },
  {
    id: 'prod-5',
    name: 'Fudgy Belgian Walnut Brownie Box',
    slug: 'fudgy-belgian-walnut-brownie-box',
    category: 'Brownies',
    price: 1,
    originalPrice: 650,
    weight: 'Box of 6',
    description: 'Thick, crackly top fudgy brownies baked with pure Callebaut dark chocolate and loaded with roasted California walnuts.',
    image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80',
    isEggless: true,
    featured: false,
    inStock: true,
    rating: 4.9,
    badge: 'Popular',
    createdAt: '2026-01-14T10:00:00Z'
  },
  {
    id: 'prod-6',
    name: 'Lotus Biscoff Baked Cheesecake',
    slug: 'lotus-biscoff-baked-cheesecake',
    category: 'Cheesecakes',
    price: 1,
    originalPrice: 1299,
    weight: '1 Kg',
    description: 'Slow-baked creamy New York cheesecake set on a buttery Lotus Biscoff biscuit crust and swirled with warm spiced cookie butter spread.',
    image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80',
    isEggless: true,
    featured: true,
    inStock: true,
    rating: 5.0,
    badge: 'Trending',
    createdAt: '2026-01-15T10:00:00Z'
  }
];

// Seed Bakery Orders
export const initialBakeryOrders: BakeryOrder[] = [
  {
    id: 'bk-ord-1',
    orderNumber: 'CK-BK-7492',
    userId: 'usr-student',
    customerName: 'Student Baker',
    customerPhone: '9876543210',
    customerEmail: 'student@strem.demo',
    deliveryAddress: 'Flat 4B, Emerald Garden Apartments, Anna Nagar, Chennai - 600040',
    deliveryDate: 'Tomorrow, 4:00 PM',
    messageOnCake: 'Happy 25th Birthday Priya!',
    specialInstructions: '100% Eggless, deliver with candle & knife kit',
    items: [
      {
        productId: 'prod-1',
        productName: 'Belgian Dark Chocolate Truffle Cake',
        productImage: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
        price: 799,
        quantity: 1,
        weight: '1 Kg',
        isEggless: true
      }
    ],
    totalAmount: 799,
    paymentMethod: 'WHATSAPP_UPI',
    paymentStatus: 'PAID',
    trackingStatus: 'IN_KITCHEN',
    statusHistory: [
      { status: 'ORDER_RECEIVED', timestamp: '2026-02-10T14:30:00Z', note: 'Order confirmed and registered in Strem kitchen queue.' },
      { status: 'IN_KITCHEN', timestamp: '2026-02-10T16:00:00Z', note: 'Sponge baked fresh; Chef Anisha is layering Belgian dark ganache.' }
    ],
    whatsappUrl: 'https://wa.me/917397436722?text=Order%20CK-BK-7492',
    createdAt: '2026-02-10T14:30:00Z'
  }
];

// LocalStorage Helper with fallback
class StorageService {
  private get<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      if (!data) {
        this.set(key, defaultValue);
        return defaultValue;
      }
      return JSON.parse(data) as T;
    } catch {
      return defaultValue;
    }
  }

  private set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }

  public init() {
    if (!localStorage.getItem(STORAGE_KEYS.COURSES)) {
      this.set(STORAGE_KEYS.CATEGORIES, initialCategories);
      this.set(STORAGE_KEYS.COURSES, initialCourses);
      this.set(STORAGE_KEYS.USERS, initialUsers);
      this.set(STORAGE_KEYS.ORDERS, initialOrders);
      this.set(STORAGE_KEYS.PAYMENTS, initialPayments);
      this.set(STORAGE_KEYS.ENROLLMENTS, initialEnrollments);
      this.set(STORAGE_KEYS.REVIEWS, initialReviews);
      this.set(STORAGE_KEYS.SETTINGS, initialSettings);
    }
    if (!localStorage.getItem(STORAGE_KEYS.BAKERY_PRODUCTS)) {
      this.set(STORAGE_KEYS.BAKERY_PRODUCTS, initialBakeryProducts);
    }
    if (!localStorage.getItem(STORAGE_KEYS.BAKERY_ORDERS)) {
      this.set(STORAGE_KEYS.BAKERY_ORDERS, initialBakeryOrders);
    }
  }

  // --- Auth & Session ---
  public getCurrentUser(): User | null {
    const user = this.get<User | null>(STORAGE_KEYS.SESSION, null);
    if (!user) return null;
    if (user.role === 'admin' || user.role === 'ADMIN') {
      return {
        ...user,
        name: user.name && user.name !== 'Administrator' ? user.name : 'Chef Anisha Arthur',
        avatar: '/images/chef-anisha.jpg'
      };
    }
    return user;
  }

  public signIn(email: string, pass: string): { success: boolean; user?: User; message?: string } {
    this.init();
    const cleanEmail = email.trim().toLowerCase();
    
    // Check Admin demo credentials
    if (cleanEmail === DEMO_ADMIN.email.toLowerCase()) {
      if (pass === DEMO_ADMIN.password) {
        const baseAdmin = this.getUsers().find(u => u.role === 'admin') || initialUsers[0];
        const adminUser: User = {
          ...baseAdmin,
          name: 'Chef Anisha Arthur',
          avatar: '/images/chef-anisha.jpg'
        };
        this.set(STORAGE_KEYS.SESSION, adminUser);
        return { success: true, user: adminUser };
      }
      return { success: false, message: 'Invalid administrator password.' };
    }

    // Check Student demo credentials
    if (cleanEmail === DEMO_STUDENT.email.toLowerCase()) {
      if (pass === DEMO_STUDENT.password) {
        const studentUser = this.getUsers().find(u => u.email.toLowerCase() === DEMO_STUDENT.email.toLowerCase()) || initialUsers[1];
        this.set(STORAGE_KEYS.SESSION, studentUser);
        return { success: true, user: studentUser };
      }
      return { success: false, message: 'Invalid student password.' };
    }

    // Check any newly registered user in local storage
    const existing = this.getUsers().find(u => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      // In this frontend demo adapter, accept their chosen password
      this.set(STORAGE_KEYS.SESSION, existing);
      return { success: true, user: existing };
    }

    return { success: false, message: 'No registered demo account found for this email address.' };
  }

  public signUp(name: string, email: string, _pass: string): { success: boolean; user?: User; message?: string } {
    this.init();
    const cleanEmail = email.trim().toLowerCase();
    const users = this.getUsers();

    if (users.some(u => u.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: 'An account with this email already exists in demo storage.' };
    }

    // New accounts ALWAYS receive student role
    const newUser: User = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      role: 'student',
      avatar: '',
      status: 'active',
      bio: 'Enthusiastic baker learning with Strem.',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.set(STORAGE_KEYS.USERS, users);
    this.set(STORAGE_KEYS.SESSION, newUser);

    return { success: true, user: newUser };
  }

  public signOut(): void {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }

  // --- Users ---
  public getUsers(): User[] {
    return this.get<User[]>(STORAGE_KEYS.USERS, initialUsers);
  }

  public updateUserStatus(userId: string, status: 'active' | 'suspended'): void {
    const users = this.getUsers().map(u => (u.id === userId ? { ...u, status } : u));
    this.set(STORAGE_KEYS.USERS, users);
  }

  private notifyDataChange(): void {
    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new Event('strem-data-updated'));
      } catch {}
    }
  }

  // --- Categories ---
  public getCategories(): Category[] {
    return this.get<Category[]>(STORAGE_KEYS.CATEGORIES, initialCategories);
  }

  public setCategories(categories: Category[]): void {
    this.set(STORAGE_KEYS.CATEGORIES, categories);
    this.notifyDataChange();
  }

  public saveCategory(cat: Omit<Category, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Category {
    const categories = this.getCategories();
    const now = new Date().toISOString();
    if (cat.id) {
      const idx = categories.findIndex(c => c.id === cat.id);
      if (idx !== -1) {
        categories[idx] = { ...categories[idx], ...cat, updatedAt: now };
        this.set(STORAGE_KEYS.CATEGORIES, categories);
        this.notifyDataChange();
        return categories[idx];
      }
    }
    const newCat: Category = {
      ...cat,
      id: cat.id || `cat-${Date.now()}`,
      courseCount: cat.courseCount ?? 0,
      createdAt: now,
      updatedAt: now
    };
    categories.push(newCat);
    this.set(STORAGE_KEYS.CATEGORIES, categories);
    this.notifyDataChange();
    return newCat;
  }

  public deleteCategory(catId: string): boolean {
    const categories = this.getCategories().filter(c => c.id !== catId);
    this.set(STORAGE_KEYS.CATEGORIES, categories);
    // Delete courses belonging to this category as well
    const remainingCourses = this.getCourses().filter(c => c.categoryId !== catId);
    this.set(STORAGE_KEYS.COURSES, remainingCourses);
    this.notifyDataChange();
    return true;
  }

  public setCourses(courses: Course[]): void {
    this.set(STORAGE_KEYS.COURSES, courses);
    this.notifyDataChange();
  }

  // --- Courses ---
  public getCourses(): Course[] {
    const courses = this.get<Course[]>(STORAGE_KEYS.COURSES, initialCourses);
    return courses.map(c => {
      let mods = c.modules;
      if (!mods || mods.length === 0) {
        const seed = initialCourses.find(sc => sc.id === c.id);
        if (seed && seed.modules && seed.modules.length > 0) {
          mods = seed.modules;
        } else {
          mods = [];
        }
      }

      return {
        ...c,
        instructorName: 'Chef Anisha Arthur',
        instructor_name: 'Chef Anisha Arthur',
        instructorAvatar: '/images/chef-anisha.jpg',
        instructor_avatar: '/images/chef-anisha.jpg',
        instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem with over 10 years of bespoke artisanal pastry experience.',
        modules: mods
      };
    });
  }

  public getCourseBySlug(slug: string): Course | undefined {
    if (!slug) return undefined;
    const cleanSlug = slug.trim().toLowerCase();
    return this.getCourses().find(c => {
      const cSlug = (c.slug || '').trim().toLowerCase();
      const cId = (c.id || '').trim().toLowerCase();
      const cTitleSlug = (c.title || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      return cSlug === cleanSlug || cId === cleanSlug || cTitleSlug === cleanSlug;
    });
  }

  public getCourseById(id: string): Course | undefined {
    if (!id) return undefined;
    const cleanId = id.trim().toLowerCase();
    return this.getCourses().find(c => {
      const cId = (c.id || '').trim().toLowerCase();
      const cSlug = (c.slug || '').trim().toLowerCase();
      return cId === cleanId || cSlug === cleanId;
    });
  }

  public saveCourse(courseData: Partial<Course> & { title: string }): Course {
    const courses = this.getCourses();
    const now = new Date().toISOString();
    const slug = courseData.slug || courseData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    if (courseData.id || courseData.slug) {
      const idx = courses.findIndex(c => 
        (courseData.id && (c.id === courseData.id || c.slug === courseData.id)) ||
        (courseData.slug && (c.slug === courseData.slug || c.id === courseData.slug))
      );
      if (idx !== -1) {
        const mods = courseData.modules || courses[idx].modules || [];
        const stats = this.calculateCourseDuration(mods);
        courses[idx] = {
          ...courses[idx],
          ...courseData,
          modules: mods,
          moduleCount: mods.length,
          lessonCount: mods.reduce((acc, m) => acc + (m.lessons?.length || 0), 0),
          totalDuration: courseData.totalDuration || stats.totalDuration,
          slug,
          updatedAt: now
        } as Course;
        this.set(STORAGE_KEYS.COURSES, courses);
        this.notifyDataChange();
        return courses[idx];
      }
    }

    // Newly created course: default price ₹499
    const newCourse: Course = {
      id: `course-${Date.now()}`,
      title: courseData.title,
      slug,
      shortDescription: courseData.shortDescription || 'Discover professional techniques with Strem.',
      description: courseData.description || 'Comprehensive step-by-step masterclass covering essential to advanced baking art.',
      thumbnail: courseData.thumbnail || '/images/hero-cake.png',
      previewMedia: courseData.previewMedia || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      categoryId: courseData.categoryId || 'cat-1',
      categoryName: courseData.categoryName || 'Cake Baking',
      instructorId: 'inst-1',
      instructorName: 'Chef Anisha Arthur',
      instructorAvatar: '/images/chef-anisha.jpg',
      instructorBio: 'Founder, Executive Pastry Chef & Creative Director at Strem.',
      skillLevel: courseData.skillLevel || 'All Levels',
      learningOutcomes: courseData.learningOutcomes || ['Master core culinary techniques', 'Create presentation-ready celebration cakes'],
      prerequisites: courseData.prerequisites || ['Basic kitchen enthusiasm'],
      equipmentNeeded: courseData.equipmentNeeded || ['Standard baking pans and whisk'],
      price: typeof courseData.price === 'number' ? courseData.price : 1,
      originalPrice: courseData.originalPrice || 1299,
      status: courseData.status || 'published',
      featured: courseData.featured ?? false,
      totalDuration: courseData.totalDuration || '2h 15m',
      moduleCount: courseData.modules ? courseData.modules.length : 1,
      lessonCount: courseData.modules ? courseData.modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) : 3,
      rating: 5.0,
      reviewCount: 1,
      createdAt: now,
      updatedAt: now,
      modules: courseData.modules || [
        {
          id: `mod-${Date.now()}-1`,
          courseId: `course-${Date.now()}`,
          title: 'Module 1: Foundations & Preparation',
          description: 'Essential equipment, base prep and recipe chemistry.',
          order: 1,
          lessons: [
            {
              id: `les-${Date.now()}-1`,
              moduleId: `mod-${Date.now()}-1`,
              title: 'Lesson 1: Introduction and Mise en Place',
              description: 'Setting up your workstation and balancing ingredients.',
              videoReference: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
              duration: '15:00',
              durationSeconds: 900,
              isPreview: true,
              status: 'published',
              order: 1
            }
          ]
        }
      ]
    };

    courses.unshift(newCourse);
    this.set(STORAGE_KEYS.COURSES, courses);
    return newCourse;
  }

  public deleteCourse(courseId: string): boolean {
    const courses = this.getCourses().filter(c => c.id !== courseId);
    this.set(STORAGE_KEYS.COURSES, courses);
    this.notifyDataChange();
    return true;
  }

  public calculateCourseDuration(modules?: Module[]): { totalDuration: string; lessonCount: number; moduleCount: number } {
    if (!modules || modules.length === 0) {
      return { totalDuration: '0m', lessonCount: 0, moduleCount: 0 };
    }
    let totalSeconds = 0;
    let totalLessons = 0;

    modules.forEach(m => {
      (m.lessons || []).forEach(l => {
        totalLessons += 1;
        if (l.durationSeconds) {
          totalSeconds += l.durationSeconds;
        } else if (l.duration) {
          const parts = l.duration.split(':').map(Number);
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            totalSeconds += parts[0] * 60 + parts[1];
          } else if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
            totalSeconds += parts[0] * 3600 + parts[1] * 60 + parts[2];
          }
        }
      });
    });

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const totalDuration = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

    return { totalDuration, lessonCount: totalLessons, moduleCount: modules.length };
  }

  public saveLesson(
    courseId: string,
    moduleId: string,
    lessonData: Partial<Lesson> & { title: string }
  ): { course: Course; lesson: Lesson } {
    const courses = this.getCourses();
    const courseIdx = courses.findIndex(c => c.id === courseId);
    if (courseIdx === -1) throw new Error(`Course ${courseId} not found`);

    const course = courses[courseIdx];
    if (!course.modules) course.modules = [];

    // Find target module
    let targetModule = course.modules.find(m => m.id === moduleId);
    if (!targetModule) {
      targetModule = {
        id: moduleId || `mod-${Date.now()}`,
        courseId,
        title: 'Module 1: General Curriculum',
        description: '',
        order: course.modules.length + 1,
        lessons: []
      };
      course.modules.push(targetModule);
    }

    // Parse duration seconds if given
    let durationSeconds = lessonData.durationSeconds;
    if (!durationSeconds && lessonData.duration) {
      const parts = lessonData.duration.split(':').map(Number);
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        durationSeconds = parts[0] * 60 + parts[1];
      } else if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        durationSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
      }
    }

    // Remove from any other module if it was moved
    let existingLesson: Lesson | undefined;
    course.modules.forEach(m => {
      const lIdx = (m.lessons || []).findIndex(l => l.id === lessonData.id);
      if (lIdx !== -1) {
        existingLesson = m.lessons[lIdx];
        if (m.id !== moduleId) {
          m.lessons.splice(lIdx, 1);
          m.lessons.forEach((l, i) => { l.order = i + 1; });
        }
      }
    });

    const lessonId = lessonData.id || existingLesson?.id || `les-${Date.now()}`;
    const targetLessons = targetModule.lessons || (targetModule.lessons = []);
    const existingIdxInTarget = targetLessons.findIndex(l => l.id === lessonId);

    const updatedLesson: Lesson = {
      id: lessonId,
      moduleId: targetModule.id,
      title: lessonData.title.trim(),
      description: lessonData.description?.trim() || '',
      videoReference: lessonData.videoReference?.trim() || '',
      duration: lessonData.duration?.trim() || (durationSeconds ? `${Math.floor(durationSeconds / 60)}:${String(durationSeconds % 60).padStart(2, '0')}` : '10:00'),
      durationSeconds: durationSeconds || 600,
      isPreview: lessonData.isPreview ?? false,
      status: lessonData.status || 'published',
      order: lessonData.order || (existingIdxInTarget !== -1 ? targetLessons[existingIdxInTarget].order : targetLessons.length + 1),
      resources: lessonData.resources || existingLesson?.resources || []
    };

    if (existingIdxInTarget !== -1) {
      targetLessons[existingIdxInTarget] = updatedLesson;
    } else {
      targetLessons.push(updatedLesson);
    }

    // Normalize ordering in target module
    targetLessons.forEach((l, i) => { l.order = i + 1; });

    // Recalculate stats
    const stats = this.calculateCourseDuration(course.modules);
    course.lessonCount = stats.lessonCount;
    course.moduleCount = stats.moduleCount;
    course.totalDuration = stats.totalDuration;
    course.updatedAt = new Date().toISOString();

    courses[courseIdx] = course;
    this.set(STORAGE_KEYS.COURSES, courses);

    return { course, lesson: updatedLesson };
  }

  public deleteLesson(courseId: string, moduleId: string, lessonId: string): boolean {
    const courses = this.getCourses();
    const courseIdx = courses.findIndex(c => c.id === courseId);
    if (courseIdx === -1) return false;

    const course = courses[courseIdx];
    if (!course.modules) return false;

    const module = course.modules.find(m => m.id === moduleId);
    if (!module || !module.lessons) return false;

    const lIdx = module.lessons.findIndex(l => l.id === lessonId);
    if (lIdx === -1) return false;

    module.lessons.splice(lIdx, 1);
    module.lessons.forEach((l, i) => { l.order = i + 1; });

    const stats = this.calculateCourseDuration(course.modules);
    course.lessonCount = stats.lessonCount;
    course.moduleCount = stats.moduleCount;
    course.totalDuration = stats.totalDuration;
    course.updatedAt = new Date().toISOString();

    courses[courseIdx] = course;
    this.set(STORAGE_KEYS.COURSES, courses);
    return true;
  }

  public reorderLesson(courseId: string, moduleId: string, lessonId: string, direction: 'up' | 'down'): boolean {
    const courses = this.getCourses();
    const courseIdx = courses.findIndex(c => c.id === courseId);
    if (courseIdx === -1) return false;

    const course = courses[courseIdx];
    if (!course.modules) return false;

    const module = course.modules.find(m => m.id === moduleId);
    if (!module || !module.lessons || module.lessons.length < 2) return false;

    const idx = module.lessons.findIndex(l => l.id === lessonId);
    if (idx === -1) return false;

    if (direction === 'up' && idx > 0) {
      const temp = module.lessons[idx];
      module.lessons[idx] = module.lessons[idx - 1];
      module.lessons[idx - 1] = temp;
    } else if (direction === 'down' && idx < module.lessons.length - 1) {
      const temp = module.lessons[idx];
      module.lessons[idx] = module.lessons[idx + 1];
      module.lessons[idx + 1] = temp;
    } else {
      return false;
    }

    module.lessons.forEach((l, i) => { l.order = i + 1; });
    courses[courseIdx] = course;
    this.set(STORAGE_KEYS.COURSES, courses);
    return true;
  }

  public addModule(courseId: string, title: string, description?: string): Module | null {
    const courses = this.getCourses();
    const courseIdx = courses.findIndex(c => c.id === courseId);
    if (courseIdx === -1) return null;

    const course = courses[courseIdx];
    if (!course.modules) course.modules = [];

    const newModule: Module = {
      id: `mod-${Date.now()}-${course.modules.length + 1}`,
      courseId,
      title: title.trim(),
      description: description?.trim() || '',
      order: course.modules.length + 1,
      lessons: []
    };

    course.modules.push(newModule);
    course.moduleCount = course.modules.length;
    courses[courseIdx] = course;
    this.set(STORAGE_KEYS.COURSES, courses);
    return newModule;
  }

  // --- Enrollments & Learning Access ---
  public getEnrollments(): Enrollment[] {
    return this.get<Enrollment[]>(STORAGE_KEYS.ENROLLMENTS, initialEnrollments);
  }

  public getStudentEnrollments(userId: string): Enrollment[] {
    return this.getEnrollments().filter(e => e.userId === userId);
  }

  public isEnrolled(userId: string, courseId: string): boolean {
    return this.getEnrollments().some(e => e.userId === userId && e.courseId === courseId);
  }

  public toggleLessonCompleted(userId: string, courseId: string, lessonId: string): Enrollment | null {
    const enrollments = this.getEnrollments();
    const idx = enrollments.findIndex(e => e.userId === userId && e.courseId === courseId);
    const course = this.getCourseById(courseId);
    const totalLessons = course ? (course.lessonCount || 6) : 6;

    if (idx === -1) {
      const newEnr: Enrollment = {
        id: `enr_${userId}_${courseId}`,
        userId,
        courseId,
        activatedAt: new Date().toISOString(),
        progress: Math.min(100, Math.round((1 / totalLessons) * 100)),
        completedLessonIds: [lessonId],
        lastAccessedLessonId: lessonId
      };
      enrollments.push(newEnr);
      this.set(STORAGE_KEYS.ENROLLMENTS, enrollments);
      return newEnr;
    }

    const current = enrollments[idx];
    const completed = new Set(current.completedLessonIds || []);

    if (completed.has(lessonId)) {
      completed.delete(lessonId);
    } else {
      completed.add(lessonId);
    }

    const updatedCompleted = Array.from(completed);
    const progress = Math.min(100, Math.round((updatedCompleted.length / totalLessons) * 100));

    enrollments[idx] = {
      ...current,
      completedLessonIds: updatedCompleted,
      progress,
      lastAccessedLessonId: lessonId
    };

    this.set(STORAGE_KEYS.ENROLLMENTS, enrollments);
    return enrollments[idx];
  }

  // --- Orders & Simulated Purchase Flow ---
  public getOrders(): Order[] {
    return this.get<Order[]>(STORAGE_KEYS.ORDERS, initialOrders);
  }

  public deleteOrder(orderIdOrNumber: string): boolean {
    const orders = this.getOrders().filter(o => o.id !== orderIdOrNumber && o.orderNumber !== orderIdOrNumber);
    this.set(STORAGE_KEYS.ORDERS, orders);
    return true;
  }

  public getPayments(): Payment[] {
    return this.get<Payment[]>(STORAGE_KEYS.PAYMENTS, initialPayments);
  }

  public processSimulatedPurchase(
    user: User,
    course: Course,
    paymentMethod: 'Credit Card' | 'Debit Card' | 'UPI' | 'Net Banking' = 'Credit Card'
  ): { success: boolean; order: Order; payment: Payment; enrollment: Enrollment } {
    const now = new Date().toISOString();
    const orderId = `ord-${Date.now()}`;
    const orderNumber = `ORD-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Create Order
    const newOrder: Order = {
      id: orderId,
      orderNumber,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      courseId: course.id,
      courseTitle: course.title,
      courseThumbnail: course.thumbnail,
      amount: course.price,
      paymentStatus: 'paid',
      orderStatus: 'completed',
      createdAt: now
    };

    // 2. Create Payment Record
    const newPayment: Payment = {
      id: `pay-${Date.now()}`,
      orderId,
      orderNumber,
      userId: user.id,
      userName: user.name,
      courseTitle: course.title,
      amount: course.price,
      provider: paymentMethod === 'UPI' ? 'UPI (Simulated)' : 'Stripe (Simulated)',
      paymentMethod,
      transactionReference: `txn_sim_${Math.random().toString(36).substring(2, 12).toUpperCase()}`,
      status: 'successful',
      createdAt: now
    };

    // 3. Grant Enrollment & Access
    const newEnrollment: Enrollment = {
      id: `enr-${Date.now()}`,
      userId: user.id,
      courseId: course.id,
      orderId,
      purchasedAt: now,
      progress: 0,
      completedLessonIds: []
    };

    // Persist all
    const orders = this.getOrders();
    orders.unshift(newOrder);
    this.set(STORAGE_KEYS.ORDERS, orders);

    const payments = this.getPayments();
    payments.unshift(newPayment);
    this.set(STORAGE_KEYS.PAYMENTS, payments);

    const enrollments = this.getEnrollments();
    enrollments.unshift(newEnrollment);
    this.set(STORAGE_KEYS.ENROLLMENTS, enrollments);

    return {
      success: true,
      order: newOrder,
      payment: newPayment,
      enrollment: newEnrollment
    };
  }

  public refundOrder(orderId: string): boolean {
    const orders = this.getOrders().map(o => (o.id === orderId ? { ...o, paymentStatus: 'refunded' as const, orderStatus: 'refunded' as const } : o));
    this.set(STORAGE_KEYS.ORDERS, orders);

    const payments = this.getPayments().map(p => (p.orderId === orderId ? { ...p, status: 'refunded' as const } : p));
    this.set(STORAGE_KEYS.PAYMENTS, payments);
    return true;
  }

  // --- Reviews ---
  public getReviews(): Review[] {
    const stored = this.get<Review[]>(STORAGE_KEYS.REVIEWS, []);
    const cleaned = stored.filter(r => !LEGACY_SEED_REVIEW_ID.test(r.id));
    if (cleaned.length !== stored.length) {
      this.set(STORAGE_KEYS.REVIEWS, cleaned);
    }
    return cleaned;
  }

  public getApprovedReviews(): Review[] {
    return this.getReviews().filter(r => r.status === 'approved');
  }

  public getReviewsForCourse(courseId: string, courseTitle?: string): Review[] {
    const allApproved = this.getApprovedReviews();
    const cleanId = (courseId || '').trim().toLowerCase();
    const cleanTitle = (courseTitle || '').trim().toLowerCase();
    const matched = allApproved.filter(r => {
      const rCourseId = (r.courseId || '').trim().toLowerCase();
      const rTitle = (r.courseTitle || '').trim().toLowerCase();
      return rCourseId === cleanId || (cleanTitle && (rTitle.includes(cleanTitle) || cleanTitle.includes(rTitle)));
    });
    return matched.length > 0 ? matched : allApproved;
  }

  public updateReviewStatus(reviewId: string, status: 'approved' | 'pending' | 'hidden'): void {
    const reviews = this.getReviews().map(r => (r.id === reviewId ? { ...r, status } : r));
    this.set(STORAGE_KEYS.REVIEWS, reviews);
  }

  public addReview(reviewData: Omit<Review, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Review {
    const reviews = this.getReviews();
    const newReview: Review = {
      id: reviewData.id || `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      userId: reviewData.userId,
      userName: reviewData.userName,
      userAvatar: reviewData.userAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
      courseId: reviewData.courseId,
      courseTitle: reviewData.courseTitle,
      rating: reviewData.rating,
      comment: reviewData.comment,
      studentCreationImg: reviewData.studentCreationImg,
      status: reviewData.status || 'approved',
      createdAt: reviewData.createdAt || new Date().toISOString()
    };
    const updated = [newReview, ...reviews];
    this.set(STORAGE_KEYS.REVIEWS, updated);

    // Sync course review count in cache
    try {
      const courses = this.getCourses();
      const courseIdx = courses.findIndex(c => c.id === reviewData.courseId);
      if (courseIdx !== -1) {
        const currentCourse = courses[courseIdx];
        const newCount = (currentCourse.reviewCount || currentCourse.reviewsCount || 0) + 1;
        courses[courseIdx] = {
          ...currentCourse,
          reviewCount: newCount,
          reviewsCount: newCount
        };
        this.set(STORAGE_KEYS.COURSES, courses);
      }
    } catch (e) {
      console.warn('Failed to sync course review count', e);
    }

    return newReview;
  }

  public updateReview(reviewId: string, updates: Partial<Pick<Review, 'rating' | 'comment' | 'studentCreationImg' | 'status'>>): Review | null {
    const reviews = this.getReviews();
    const idx = reviews.findIndex(r => r.id === reviewId);
    if (idx === -1) return null;
    reviews[idx] = { ...reviews[idx], ...updates };
    this.set(STORAGE_KEYS.REVIEWS, reviews);
    return reviews[idx];
  }

  public getUserReviewForCourse(userId: string, courseId: string): Review | undefined {
    const reviews = this.getReviews();
    const cleanId = (courseId || '').trim().toLowerCase();
    return reviews.find(r => r.userId === userId && (r.courseId || '').trim().toLowerCase() === cleanId);
  }

  public deleteReview(reviewId: string): void {
    const reviews = this.getReviews().filter(r => r.id !== reviewId);
    this.set(STORAGE_KEYS.REVIEWS, reviews);
  }

  public clearAllReviews(): void {
    this.set(STORAGE_KEYS.REVIEWS, []);
  }

  // --- Settings ---
  public getSettings(): AcademySettings {
    return this.get<AcademySettings>(STORAGE_KEYS.SETTINGS, initialSettings);
  }

  public updateSettings(settings: Partial<AcademySettings>): AcademySettings {
    const current = this.getSettings();
    const updated = { ...current, ...settings };
    this.set(STORAGE_KEYS.SETTINGS, updated);
    return updated;
  }

  // --- Metrics ---
  public getAdminMetrics() {
    const courses = this.getCourses();
    const orders = this.getOrders();
    const payments = this.getPayments();
    const students = this.getUsers().filter(u => u.role === 'student');

    const totalRevenue = payments
      .filter(p => p.status === 'successful')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const pendingOrders = orders.filter(o => o.orderStatus === 'processing' || o.paymentStatus === 'pending').length;

    return {
      totalCourses: courses.length,
      publishedCourses: courses.filter(c => c.status === 'published').length,
      totalStudents: students.length,
      totalOrders: orders.length,
      revenue: totalRevenue,
      pendingPayments: pendingOrders,
      recentOrders: orders.slice(0, 5),
      recentStudents: students.slice(0, 5),
      popularCourses: courses.slice(0, 4)
    };
  }

  // --- Bakery Products (E-Commerce Addon) ---
  public getBakeryProducts(): BakeryProduct[] {
    this.init();
    return this.get<BakeryProduct[]>(STORAGE_KEYS.BAKERY_PRODUCTS, initialBakeryProducts);
  }

  public getBakeryProductById(id: string): BakeryProduct | undefined {
    return this.getBakeryProducts().find(p => p.id === id);
  }

  public getBakeryProductBySlug(slug: string): BakeryProduct | undefined {
    return this.getBakeryProducts().find(p => p.slug === slug);
  }

  public saveBakeryProduct(product: Partial<BakeryProduct> & { name: string; price: number; category: any }): BakeryProduct {
    const products = this.getBakeryProducts();
    const existingIdx = product.id ? products.findIndex(p => p.id === product.id) : -1;

    if (existingIdx >= 0) {
      const updated = {
        ...products[existingIdx],
        ...product,
        price: Number(product.price),
        originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined
      };
      products[existingIdx] = updated as BakeryProduct;
      this.set(STORAGE_KEYS.BAKERY_PRODUCTS, products);
      return updated as BakeryProduct;
    } else {
      const newProduct: BakeryProduct = {
        id: product.id || `prod-${Date.now()}`,
        name: product.name,
        slug: product.slug || product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        category: product.category || 'Cakes',
        price: Number(product.price),
        originalPrice: product.originalPrice ? Number(product.originalPrice) : undefined,
        weight: product.weight || '1 Kg',
        description: product.description || '',
        image: product.image || 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
        isEggless: product.isEggless ?? true,
        featured: product.featured ?? false,
        inStock: product.inStock ?? true,
        badge: product.badge,
        createdAt: new Date().toISOString()
      };
      products.unshift(newProduct);
      this.set(STORAGE_KEYS.BAKERY_PRODUCTS, products);
      return newProduct;
    }
  }

  public deleteBakeryProduct(id: string): boolean {
    const products = this.getBakeryProducts();
    const filtered = products.filter(p => p.id !== id);
    if (filtered.length !== products.length) {
      this.set(STORAGE_KEYS.BAKERY_PRODUCTS, filtered);
      return true;
    }
    return false;
  }

  // --- Bakery Orders & Tracking ---
  public getBakeryOrders(): BakeryOrder[] {
    this.init();
    return this.get<BakeryOrder[]>(STORAGE_KEYS.BAKERY_ORDERS, initialBakeryOrders);
  }

  public getBakeryOrdersByUserId(userId: string): BakeryOrder[] {
    return this.getBakeryOrders().filter(o => o.userId === userId);
  }

  public getBakeryOrderByNumber(orderNumber: string): BakeryOrder | undefined {
    const clean = orderNumber.trim().toUpperCase();
    return this.getBakeryOrders().find(o => o.orderNumber.toUpperCase() === clean || o.id === clean);
  }

  public createBakeryOrder(orderData: Omit<BakeryOrder, 'id' | 'orderNumber' | 'createdAt' | 'trackingStatus'>): BakeryOrder {
    const orders = this.getBakeryOrders();
    const orderNumber = `CK-BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: BakeryOrder = {
      ...orderData,
      id: `bk-ord-${Date.now()}`,
      orderNumber,
      trackingStatus: 'ORDER_RECEIVED',
      statusHistory: [
        {
          status: 'ORDER_RECEIVED',
          timestamp: new Date().toISOString(),
          note: 'Order confirmed and registered in Strem kitchen queue.'
        }
      ],
      createdAt: new Date().toISOString()
    };
    orders.unshift(newOrder);
    this.set(STORAGE_KEYS.BAKERY_ORDERS, orders);
    return newOrder;
  }

  public updateBakeryOrderStatus(orderId: string, status: ProductTrackingStatus, note?: string): BakeryOrder | null {
    const orders = this.getBakeryOrders();
    const idx = orders.findIndex(o => o.id === orderId || o.orderNumber === orderId);
    if (idx < 0) return null;

    const currentOrder = orders[idx];
    const history = currentOrder.statusHistory || [];
    history.push({
      status,
      timestamp: new Date().toISOString(),
      note: note || `Status updated to ${status.replace(/_/g, ' ')}`
    });

    const updated: BakeryOrder = {
      ...currentOrder,
      trackingStatus: status,
      statusHistory: history,
      updatedAt: new Date().toISOString()
    };

    orders[idx] = updated;
    this.set(STORAGE_KEYS.BAKERY_ORDERS, orders);
    return updated;
  }

  public formatINR(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  }
}

export const storageService = new StorageService();
// Initialize storage
storageService.init();
