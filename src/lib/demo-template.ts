import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { DEFAULT_APPEARANCE } from "@/lib/appearance";

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/**
 * Populates an isolated Sweet Crumbs Bakery workspace for either the canonical
 * demo showcase or a visitor's isolated sandbox demo session.
 */
export async function seedSweetCrumbsData(options?: {
  ownerEmail?: string;
  slug?: string;
  name?: string;
  keepCleanStorefront?: boolean;
}) {
  const email = options?.ownerEmail || "demo@sweetcrumbs.nexbiz.app";
  const slug = options?.slug || "sweet-crumbs-bakery";
  const businessName = options?.name || "Sweet Crumbs Bakery";

  const existing = await prisma.business.findUnique({ where: { slug } });
  if (existing) {
    return existing;
  }

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        name: "Ananya Kapoor",
        passwordHash: hashPassword(crypto.randomBytes(16).toString("hex")),
        role: "OWNER",
        phone: "+91 98110 44290",
        preferredLang: "en",
        authProvider: "demo",
        isDemo: true,
      },
    });
  }

  const business = await prisma.business.create({
    data: {
      ownerId: user.id,
      name: businessName,
      slug,
      category: "Home Bakery & Artisan Desserts",
      tagline: "Small-batch celebration cakes, sourdough & festive gift hampers",
      description:
        "Sweet Crumbs Bakery is an independent home-based artisan bakery in Chandigarh crafting made-to-order celebration cakes, naturally fermented sourdough, tea-time cookies, and seasonal gift boxes.",
      email: "hello@sweetcrumbs.example",
      phone: "+91 98110 44290",
      address: "House 42, Sector 18-A",
      city: "Chandigarh",
      state: "Punjab",
      gstin: "04DEMO1234F1Z5",
      currency: "INR",
      isDemo: true,
      plan: "PRO",
      themeSettings: JSON.stringify(DEFAULT_APPEARANCE),
      notificationPrefs: JSON.stringify({
        lowStock: true,
        pendingPayments: true,
        newOrders: true,
        festivalReminders: true,
      }),
    },
  });

  // 1. Products (with realistic pricing, cost, stock, and low-stock items)
  const products = await Promise.all([
    prisma.product.create({
      data: {
        businessId: business.id,
        name: "Belgian Dark Chocolate Truffle Cake (1 kg)",
        sku: "SCB-CAKE-01",
        category: "Celebration Cakes",
        description: "Rich 54% Belgian dark couverture ganache layered over moist cocoa sponge.",
        price: 1650,
        costPrice: 740,
        discountPercent: 0,
        stock: 14,
        lowStockThreshold: 5,
        unit: "cakes",
        imageUrl: "/tiles/tile-bakery-cake.svg",
        isAvailable: true,
        supplierName: "CocaoCraft Distributors",
        supplierContact: "+91 98201 11223",
      },
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: "Artisan Country Sourdough Loaf",
        sku: "SCB-BRD-02",
        category: "Artisan Breads",
        description: "36-hour cold-fermented organic whole wheat & stoneground sourdough loaf.",
        price: 380,
        costPrice: 135,
        discountPercent: 0,
        stock: 22,
        lowStockThreshold: 8,
        unit: "loaves",
        imageUrl: "/tiles/tile-storefront.svg",
        isAvailable: true,
        supplierName: "Organic Mills Punjab",
        supplierContact: "+91 98765 33210",
      },
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: "Spiced Cardamom & Pistachio Butter Cookies (Box of 12)",
        sku: "SCB-COK-03",
        category: "Cookies & Tea Time",
        description: "Melt-in-mouth cultured butter sablés infused with freshly crushed green cardamom.",
        price: 540,
        costPrice: 210,
        discountPercent: 10,
        stock: 3, // Low stock!
        lowStockThreshold: 6,
        unit: "boxes",
        imageUrl: "/tiles/tile-bakery-cookies.svg",
        isAvailable: true,
        supplierName: "Amul Dairy & Dryfruit Co.",
        supplierContact: "+91 99142 88910",
      },
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: "Rose & Pistachio Tres Leches Cupcake Box (6 pcs)",
        sku: "SCB-CUP-04",
        category: "Cupcakes & Jars",
        description: "Three-milk soaked vanilla sponge topped with whipped mascarpone and rose petals.",
        price: 780,
        costPrice: 310,
        discountPercent: 0,
        stock: 11,
        lowStockThreshold: 5,
        unit: "boxes",
        imageUrl: "/tiles/tile-bakery-cupcake.svg",
        isAvailable: true,
        supplierName: "DairyPure Farms",
        supplierContact: "+91 98155 77102",
      },
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: "Signature Festive Assorted Gift Hamper",
        sku: "SCB-HMP-05",
        category: "Festive Hampers",
        description: "Curated rigid box with 2 brownie bars, 6 cardamom cookies, and hazelnut praline jar.",
        price: 1450,
        costPrice: 620,
        discountPercent: 5,
        stock: 2, // Low stock!
        lowStockThreshold: 5,
        unit: "hampers",
        imageUrl: "/tiles/tile-festival.svg",
        isAvailable: true,
        supplierName: "PackRight Rigid Boxes",
        supplierContact: "+91 97800 54129",
      },
    }),
    prisma.product.create({
      data: {
        businessId: business.id,
        name: "Sugar-Free Almond Berry Tart",
        sku: "SCB-TRT-06",
        category: "Health-Conscious Bakes",
        description: "Almond flour crust filled with date-sweetened dark chocolate & seasonal berries.",
        price: 890,
        costPrice: 440,
        discountPercent: 0,
        stock: 18,
        lowStockThreshold: 4,
        unit: "tarts",
        imageUrl: "/tiles/tile-trial.svg",
        isAvailable: true,
        supplierName: "NutriBake Supplies",
        supplierContact: "+91 98120 65432",
      },
    }),
  ]);

  // 2. Inventory Movements
  await prisma.inventoryMovement.createMany({
    data: [
      {
        businessId: business.id,
        productId: products[0].id,
        type: "STOCK_IN",
        quantity: 20,
        unitCost: 740,
        supplier: "CocaoCraft Distributors",
        note: "Fresh weekend batch ingredients & prep",
        createdAt: daysAgo(12),
      },
      {
        businessId: business.id,
        productId: products[2].id,
        type: "SALE",
        quantity: 9,
        unitCost: 210,
        supplier: "",
        note: "Corporate gifting order deduction",
        createdAt: daysAgo(4),
      },
      {
        businessId: business.id,
        productId: products[4].id,
        type: "SALE",
        quantity: 8,
        unitCost: 620,
        supplier: "",
        note: "Festive advance bookings",
        createdAt: daysAgo(2),
      },
    ],
  });

  // 3. Customers (New, Returning, Frequent, Inactive)
  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        businessId: business.id,
        name: "Riya Sharma",
        email: "riya.sharma@example.com",
        phone: "+91 98761 22011",
        city: "Chandigarh",
        notes: "Prefers eggless chocolate cakes, orders every family birthday.",
        loyaltyPoints: 640,
        loyaltyTier: "GOLD",
        marketingConsent: true,
        lastPurchaseAt: daysAgo(2),
      },
    }),
    prisma.customer.create({
      data: {
        businessId: business.id,
        name: "Arjun Malhotra",
        email: "arjun.m@example.com",
        phone: "+91 98140 99321",
        city: "Mohali",
        notes: "Orders sourdough loaves twice weekly.",
        loyaltyPoints: 920,
        loyaltyTier: "PLATINUM",
        marketingConsent: true,
        lastPurchaseAt: daysAgo(1),
      },
    }),
    prisma.customer.create({
      data: {
        businessId: business.id,
        name: "Neha & Kabir Events",
        email: "events@nkstudio.example",
        phone: "+91 99880 41234",
        city: "Panchkula",
        notes: "Boutique event planner ordering bulk hampers.",
        loyaltyPoints: 410,
        loyaltyTier: "SILVER",
        marketingConsent: true,
        lastPurchaseAt: daysAgo(7),
      },
    }),
    prisma.customer.create({
      data: {
        businessId: business.id,
        name: "Vikram Sethi",
        email: "vikram.s@example.com",
        phone: "+91 97791 33409",
        city: "Chandigarh",
        notes: "Bought Diwali hamper 48 days ago.",
        loyaltyPoints: 145,
        loyaltyTier: "BRONZE",
        marketingConsent: false,
        lastPurchaseAt: daysAgo(48),
      },
    }),
    prisma.customer.create({
      data: {
        businessId: business.id,
        name: "Meera Oberoi",
        email: "meera.o@example.com",
        phone: "+91 98722 10498",
        city: "Zirakpur",
        notes: "First-time storefront order.",
        loyaltyPoints: 80,
        loyaltyTier: "BRONZE",
        marketingConsent: true,
        lastPurchaseAt: daysAgo(3),
      },
    }),
  ]);

  // 4. Orders + OrderItems
  await prisma.order.create({
    data: {
      businessId: business.id,
      orderNumber: "SCB-2026-1041",
      customerId: customers[0].id,
      customerName: customers[0].name,
      customerPhone: customers[0].phone,
      customerEmail: customers[0].email,
      source: "STOREFRONT",
      status: "COMPLETED",
      paymentStatus: "PAID",
      subtotal: 3300,
      discountAmount: 0,
      taxAmount: 165,
      total: 3465,
      notes: "Eggless requested + gold Happy Birthday topper",
      createdAt: daysAgo(2),
      items: {
        create: [
          {
            productId: products[0].id,
            productName: products[0].name,
            quantity: 2,
            unitPrice: 1650,
            total: 3300,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      businessId: business.id,
      orderNumber: "SCB-2026-1042",
      customerId: customers[1].id,
      customerName: customers[1].name,
      customerPhone: customers[1].phone,
      customerEmail: customers[1].email,
      source: "MANUAL",
      status: "COMPLETED",
      paymentStatus: "PAID",
      subtotal: 1900,
      discountAmount: 0,
      taxAmount: 95,
      total: 1995,
      notes: "Weekly sourdough subscription pack",
      createdAt: daysAgo(1),
      items: {
        create: [
          {
            productId: products[1].id,
            productName: products[1].name,
            quantity: 5,
            unitPrice: 380,
            total: 1900,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      businessId: business.id,
      orderNumber: "SCB-2026-1043",
      customerId: customers[2].id,
      customerName: customers[2].name,
      customerPhone: customers[2].phone,
      customerEmail: customers[2].email,
      source: "STOREFRONT",
      status: "CONFIRMED",
      paymentStatus: "PARTIAL",
      subtotal: 7250,
      discountAmount: 360,
      taxAmount: 344.5,
      total: 7234.5,
      notes: "50% advance received via UPI; balance due on delivery",
      createdAt: daysAgo(5),
      items: {
        create: [
          {
            productId: products[4].id,
            productName: products[4].name,
            quantity: 5,
            unitPrice: 1450,
            total: 7250,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      businessId: business.id,
      orderNumber: "SCB-2026-1044",
      customerId: customers[4].id,
      customerName: customers[4].name,
      customerPhone: customers[4].phone,
      customerEmail: customers[4].email,
      source: "STOREFRONT",
      status: "ENQUIRY",
      paymentStatus: "UNPAID",
      subtotal: 1560,
      discountAmount: 0,
      taxAmount: 0,
      total: 1560,
      notes: "Customer enquired for Saturday tea-party delivery at 4 PM",
      createdAt: daysAgo(0),
      items: {
        create: [
          {
            productId: products[3].id,
            productName: products[3].name,
            quantity: 2,
            unitPrice: 780,
            total: 1560,
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      businessId: business.id,
      orderNumber: "SCB-2026-1035",
      customerId: customers[0].id,
      customerName: customers[0].name,
      customerPhone: customers[0].phone,
      source: "MANUAL",
      status: "COMPLETED",
      paymentStatus: "PAID",
      subtotal: 2160,
      discountAmount: 216,
      taxAmount: 97.2,
      total: 2041.2,
      notes: "Cardamom cookies corporate gifts",
      createdAt: daysAgo(24),
      items: {
        create: [
          {
            productId: products[2].id,
            productName: products[2].name,
            quantity: 4,
            unitPrice: 540,
            total: 2160,
          },
        ],
      },
    },
  });

  // 5. Smart Khata Entries across multiple months for realistic trend charts & P&L
  await prisma.khataEntry.createMany({
    data: [
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "Walk-in & Monthly Sales", category: "Celebration Cakes", amount: 28400, status: "SETTLED", paymentMode: "UPI", occurredAt: daysAgo(155), notes: "July batch cake orders" },
      { businessId: business.id, type: "EXPENSE", partyType: "SUPPLIER", partyName: "CocaoCraft & Packaging", category: "Raw Ingredients", amount: 12100, status: "SETTLED", paymentMode: "BANK", occurredAt: daysAgo(152), notes: "Chocolate, flour, boxes" },
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "August Storefront & Custom Orders", category: "Artisan Breads", amount: 34200, status: "SETTLED", paymentMode: "UPI", occurredAt: daysAgo(125), notes: "Rakhi hampers & sourdough subscriptions" },
      { businessId: business.id, type: "EXPENSE", partyType: "SUPPLIER", partyName: "Organic Mills Punjab", category: "Raw Ingredients", amount: 14800, status: "SETTLED", paymentMode: "BANK", occurredAt: daysAgo(122), notes: "Flour, butter & festive ribbons" },
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "September Event Catering", category: "Festive Hampers", amount: 41600, status: "SETTLED", paymentMode: "BANK", occurredAt: daysAgo(94), notes: "Corporate tea boxes" },
      { businessId: business.id, type: "EXPENSE", partyType: "GENERAL", partyName: "Kitchen Electricity & Gas", category: "Utilities & Ops", amount: 16200, status: "SETTLED", paymentMode: "UPI", occurredAt: daysAgo(90), notes: "Oven power + packaging + delivery" },
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "October Navratri & Diwali Pre-orders", category: "Festive Hampers", amount: 58900, status: "SETTLED", paymentMode: "UPI", occurredAt: daysAgo(62), notes: "Festive peak revenue" },
      { businessId: business.id, type: "EXPENSE", partyType: "SUPPLIER", partyName: "PackRight Rigid Boxes", category: "Packaging", amount: 22400, status: "SETTLED", paymentMode: "BANK", occurredAt: daysAgo(60), notes: "Rigid gift boxes + dryfruit stock" },
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "November Wedding & Bakery Orders", category: "Celebration Cakes", amount: 52300, status: "SETTLED", paymentMode: "UPI", occurredAt: daysAgo(32), notes: "Wedding dessert tables & sourdough" },
      { businessId: business.id, type: "EXPENSE", partyType: "SUPPLIER", partyName: "DairyPure Farms", category: "Raw Ingredients", amount: 19500, status: "SETTLED", paymentMode: "BANK", occurredAt: daysAgo(30), notes: "Mascarpone, cream & Belgian chocolate" },
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "Riya Sharma", customerId: customers[0].id, category: "Celebration Cakes", amount: 3465, status: "SETTLED", paymentMode: "UPI", occurredAt: daysAgo(2), notes: "Order #SCB-2026-1041" },
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "Arjun Malhotra", customerId: customers[1].id, category: "Artisan Breads", amount: 1995, status: "SETTLED", paymentMode: "UPI", occurredAt: daysAgo(1), notes: "Weekly sourdough order" },
      { businessId: business.id, type: "INCOME", partyType: "CUSTOMER", partyName: "December Storefront Walk-ins", category: "Cupcakes & Jars", amount: 18400, status: "SETTLED", paymentMode: "CASH", occurredAt: daysAgo(6), notes: "Weekend pop-up & store requests" },
      { businessId: business.id, type: "EXPENSE", partyType: "GENERAL", partyName: "Instagram Local Boost", category: "Marketing", amount: 3200, status: "SETTLED", paymentMode: "CARD", occurredAt: daysAgo(5), notes: "Winter hamper reel promotion" },
      { businessId: business.id, type: "RECEIVABLE", partyType: "CUSTOMER", partyName: "Neha & Kabir Events", customerId: customers[2].id, category: "Festive Hampers", amount: 3617.25, status: "PENDING", paymentMode: "UPI", dueDate: daysFromNow(3), occurredAt: daysAgo(5), notes: "Remaining 50% balance for corporate order" },
      { businessId: business.id, type: "RECEIVABLE", partyType: "CUSTOMER", partyName: "The Brew Cafe Sector 17", category: "Cookies & Tea Time", amount: 4800, status: "OVERDUE", paymentMode: "BANK", dueDate: daysAgo(2), occurredAt: daysAgo(14), notes: "Weekly cookie consignment invoice" },
      { businessId: business.id, type: "PAYABLE", partyType: "SUPPLIER", partyName: "CocaoCraft Distributors", category: "Raw Ingredients", amount: 6400, status: "PENDING", paymentMode: "BANK", dueDate: daysFromNow(5), occurredAt: daysAgo(3), notes: "Couverture chocolate restock bill" },
    ],
  });

  // 6. Invoices
  await prisma.invoice.createMany({
    data: [
      {
        businessId: business.id,
        invoiceNumber: "INV-SCB-2026-089",
        docType: "INVOICE",
        partyName: "Neha & Kabir Events",
        partyEmail: "events@nkstudio.example",
        partyPhone: "+91 99880 41234",
        partyAddress: "SCO 19, Sector 5, Panchkula",
        issueDate: daysAgo(5),
        dueDate: daysFromNow(3),
        itemsJson: JSON.stringify([
          { name: "Signature Festive Assorted Gift Hamper", qty: 5, price: 1450 },
        ]),
        subtotal: 7250,
        taxRate: 5,
        taxAmount: 344.5,
        discountAmount: 360,
        total: 7234.5,
        paymentStatus: "PARTIAL",
        notes: "50% advance settled; balance on delivery.",
      },
      {
        businessId: business.id,
        invoiceNumber: "REC-SCB-2026-088",
        docType: "RECEIPT",
        partyName: "Riya Sharma",
        partyEmail: "riya.sharma@example.com",
        partyPhone: "+91 98761 22011",
        partyAddress: "Sector 21-C, Chandigarh",
        issueDate: daysAgo(2),
        dueDate: daysAgo(2),
        itemsJson: JSON.stringify([
          { name: "Belgian Dark Chocolate Truffle Cake (1 kg)", qty: 2, price: 1650 },
        ]),
        subtotal: 3300,
        taxRate: 5,
        taxAmount: 165,
        discountAmount: 0,
        total: 3465,
        paymentStatus: "PAID",
        notes: "Paid in full via UPI.",
      },
    ],
  });

  // 7. Product Trial Lab
  await prisma.trialProduct.create({
    data: {
      businessId: business.id,
      name: "Saffron Pistachio Tres Leches Jar (250 ml)",
      category: "Experimental Desserts",
      description: "Testing premium Kashmir saffron milk-cake jars before launching for festive gifting.",
      trialQuantity: 25,
      trialPrice: 320,
      durationDays: 14,
      status: "ACTIVE",
      enquiriesCount: 19,
      trialOrdersCount: 14,
      avgRating: 4.8,
      feedbackJson: JSON.stringify([
        { customer: "Arjun M.", rating: 5, comment: "Amazing saffron aroma and not overly sweet!" },
        { customer: "Meera O.", rating: 5, comment: "Glass jar packaging feels very gift-worthy." },
        { customer: "Riya S.", rating: 4, comment: "Would love a 2-jar gift sleeve option." },
      ]),
      startedAt: daysAgo(8),
    },
  });

  // 8. Campaign Drafts
  await prisma.campaignDraft.createMany({
    data: [
      {
        businessId: business.id,
        title: "Christmas & New Year Plum Cake Pre-Book",
        channel: "INSTAGRAM",
        festival: "Christmas",
        headline: "Hand-Soaked Rum-Free Heritage Plum Cakes",
        caption: "Baked in small batches in Chandigarh with spiced berries, roasted nuts & Belgian dark chocolate glaze. Reserve your festive box early!",
        bannerTheme: "midnight",
        targetAudience: "Families & boutique corporates in Chandigarh Tricity (24-48 yrs)",
        budget: 2500,
        scheduledDate: daysFromNow(4),
        status: "SCHEDULED_LOCAL",
      },
      {
        businessId: business.id,
        title: "Sourdough Sunday Subscription Spotlight",
        channel: "WHATSAPP",
        festival: "",
        headline: "Fresh Sunday Morning Sourdough — Delivered Warm",
        caption: "36-hour naturally fermented loaves with zero commercial yeast. Reply SOURDOUGH to reserve your Sunday slot.",
        bannerTheme: "graphite",
        targetAudience: "Opted-in repeat bakery customers",
        budget: 0,
        scheduledDate: daysFromNow(2),
        status: "DRAFT",
      },
    ],
  });

  // 9. Competitor Insights
  await prisma.competitorInsight.createMany({
    data: [
      {
        businessId: business.id,
        competitorName: "Artisan Oven Co.",
        category: "Celebration Cakes",
        productName: "1 kg Belgian Chocolate Truffle Cake",
        publicPrice: 1850,
        promotionNote: "Free message plaque on weekend pre-orders (Instagram bio)",
        positioning: "Premium storefront retail",
        sourceUrl: "https://example.com/public-menu-snapshot",
        observedAt: daysAgo(4),
        opportunityNote: "Sweet Crumbs is ₹200 more competitive at ₹1,650 with personalized home-baked freshness.",
      },
      {
        businessId: business.id,
        competitorName: "Crust & Crumb Bakery",
        category: "Artisan Breads",
        productName: "Country Sourdough Loaf",
        publicPrice: 360,
        promotionNote: "Buy 3 loaves get 10% off on Wednesdays",
        positioning: "Neighborhood café",
        sourceUrl: "https://example.com/public-cafe-board",
        observedAt: daysAgo(9),
        opportunityNote: "Offer a weekly sourdough + cultured butter bundle at ₹450 to boost average order value.",
      },
    ],
  });

  // 10. Loyalty Rewards
  await prisma.loyaltyReward.createMany({
    data: [
      {
        businessId: business.id,
        title: "Free Box of 4 Cardamom Butter Cookies",
        pointsCost: 250,
        description: "Redeemable on any cake or hamper order above ₹800.",
        isActive: true,
        redemptionsCount: 12,
      },
      {
        businessId: business.id,
        title: "₹300 Off Celebration Cake",
        pointsCost: 500,
        description: "Priority baking slot + ₹300 loyalty credit.",
        isActive: true,
        redemptionsCount: 6,
      },
    ],
  });

  // 11. Reminders & Notifications
  await prisma.reminder.createMany({
    data: [
      {
        businessId: business.id,
        title: "Restock Spiced Cardamom Cookies & Rigid Hampers (Low Stock)",
        category: "Inventory",
        dueDate: daysFromNow(1),
        isDone: false,
        createdBy: "JARVIS",
      },
      {
        businessId: business.id,
        title: "Follow up on overdue ₹4,800 receivable from The Brew Cafe Sector 17",
        category: "Payments",
        dueDate: daysFromNow(0),
        isDone: false,
        createdBy: "USER",
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      {
        businessId: business.id,
        title: "Low stock alert: Signature Festive Gift Hamper (2 left)",
        body: "Stock dropped below your threshold of 5 units.",
        type: "LOW_STOCK",
        isRead: false,
        link: "/app/inventory",
      },
      {
        businessId: business.id,
        title: "New Storefront Enquiry #SCB-2026-1044",
        body: "Meera Oberoi requested 2x Rose & Pistachio Tres Leches Cupcake Boxes.",
        type: "ORDER",
        isRead: false,
        link: "/app/store",
      },
      {
        businessId: business.id,
        title: "Overdue receivable reminder",
        body: "₹4,800 from The Brew Cafe Sector 17 is 2 days past due.",
        type: "PAYMENT",
        isRead: false,
        link: "/app/khata",
      },
    ],
  });

  // 12. Community Posts (only seed once globally if empty)
  const existingCommunity = await prisma.communityPost.count();
  if (existingCommunity === 0) {
    await prisma.communityPost.createMany({
      data: [
        {
          businessId: business.id,
          authorName: "Ananya Kapoor",
          businessName: "Sweet Crumbs Bakery",
          businessCategory: "Home Bakery & Artisan Desserts",
          type: "SUCCESS_STORY",
          title: "How separating our Trial Lab jars boosted festive pre-orders by 38%",
          content:
            "Before launching Saffron Tres Leches across our full menu, we tested 25 jars in Product Trial Lab. Collecting honest feedback on sweetness and jar sleeves helped us price confidently at ₹320 before Diwali.",
          likesCount: 24,
          commentsJson: JSON.stringify([
            { author: "Karan Mehta (Veda Craft Studio)", text: "Love the idea of capping trial batches to 25 units first!", createdAt: daysAgo(3).toISOString() },
          ]),
          createdAt: daysAgo(4),
        },
        {
          businessId: business.id,
          authorName: "Rohan Verma",
          businessName: "Verma Loom & Handloom",
          businessCategory: "Apparel & Handcrafted Textiles",
          type: "DISCUSSION",
          title: "What payment terms work best for boutique B2B consignments?",
          content:
            "We supply stoles to 6 local boutiques and recently moved to 50% advance + Smart Khata reminders at 14 days. Curious how fellow SMB owners handle overdue retail receivables gracefully.",
          likesCount: 15,
          commentsJson: JSON.stringify([
            { author: "Ananya Kapoor (Sweet Crumbs Bakery)", text: "Sending polite WhatsApp invoice PDFs on Day 12 has reduced our delays sharply.", createdAt: daysAgo(1).toISOString() },
          ]),
          createdAt: daysAgo(2),
        },
        {
          businessId: business.id,
          authorName: "Priya Nair",
          businessName: "Botanica Skin Co.",
          businessCategory: "Clean Beauty & Wellness",
          type: "RESOURCE",
          title: "Checklist: Photographing products at home with natural window light",
          content:
            "Use a matte charcoal slate board near an east-facing window, avoid overhead yellow bulbs, and keep consistent 4:3 framing across your Online Storefront cards.",
          likesCount: 31,
          commentsJson: JSON.stringify([]),
          createdAt: daysAgo(6),
        },
      ],
    });
  }

  return business;
}
