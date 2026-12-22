import {
  IMPORT_TEAM_CONSTRUCTION,
  IMPORT_TEAM_HOME_FUR,
  IMPORT_TEAM_HOUSEHOLD,
  IMPORT_TEAM_SDEPTS,
  IMPORT_TEAM_TISI,
} from "./team-access";

export type TrackerRoleKey = "import" | "mdsg" | "evp" | "designer" | "photographer" | "mgmt" | "admin";
export type OrgLevelCode = "SR_MGR" | "DIV" | "DM" | "GM" | "VP" | "EVP" | "TEAM";

export interface StaffMemberDef {
  email: string;
  fullName: string;
  displayName: string;
  nickname: string;
  jobTitle: string;
  role: TrackerRoleKey;
  orgLevel: OrgLevelCode;
  groupName?: string;
  teamName?: string;
  isAdmin?: boolean;
  productGroup?: string;
  sdeptCodes: number[];
}

export const IMPORT_TEAMS = [
  { name: IMPORT_TEAM_CONSTRUCTION },
  { name: IMPORT_TEAM_HOUSEHOLD },
  { name: IMPORT_TEAM_HOME_FUR },
  { name: IMPORT_TEAM_TISI },
] as const;

export interface SdeptDef {
  code: number;
  name: string;
  vpGroup: string;
  gmDivision: string;
}

export const DESIGNER_STAFF: StaffMemberDef[] = [
  { email: "SangtNarin@chg.co.th", fullName: "Narin Sangthai", displayName: "คุณพีท", nickname: "คุณพีท", jobTitle: "Design Manager (Designer GM)", role: "designer", orgLevel: "DIV", sdeptCodes: [] },
  { email: "PoTanya@chg.co.th", fullName: "Tanya Poorin", displayName: "คุณอ้อม", nickname: "คุณอ้อม", jobTitle: "Senior Packaging Designer", role: "designer", orgLevel: "DM", sdeptCodes: [] },
  { email: "tophonthep@chg.co.th", fullName: "Phonthep Tomon", displayName: "คุณเบนซ์", nickname: "คุณเบนซ์", jobTitle: "Packaging Designer", role: "designer", orgLevel: "DM", sdeptCodes: [] },
  { email: "PhKeerati@chg.co.th", fullName: "Keerati Phonprasert", displayName: "คุณปิงปอง", nickname: "คุณปิงปอง", jobTitle: "Packaging Designer", role: "designer", orgLevel: "DM", sdeptCodes: [] },
  { email: "thteedsanu@chg.co.th", fullName: "Teedsanu Thapanamahakun", displayName: "คุณเบนซ์", nickname: "คุณเบนซ์", jobTitle: "Packaging Designer", role: "designer", orgLevel: "DM", sdeptCodes: [] },
];

const T1 = IMPORT_TEAM_CONSTRUCTION;
const T2 = IMPORT_TEAM_HOUSEHOLD;
const T3 = IMPORT_TEAM_HOME_FUR;
const T4 = IMPORT_TEAM_TISI;
const T1_SDEPTS = IMPORT_TEAM_SDEPTS[T1];
const T2_SDEPTS = IMPORT_TEAM_SDEPTS[T2];
const T3_SDEPTS = IMPORT_TEAM_SDEPTS[T3];
const T4_SDEPTS = IMPORT_TEAM_SDEPTS[T4];

export const IMPORT_STAFF: StaffMemberDef[] = [
  // Construction & Home Solution
  { email: "ChThiranun@chg.co.th", fullName: "Thiranun Chiammanchit", displayName: "คุณหมู", nickname: "คุณหมู", jobTitle: "Global Sourcing Sr.Manager", role: "import", orgLevel: "SR_MGR", teamName: T1, productGroup: "Construction and Home Solution", sdeptCodes: T1_SDEPTS },
  { email: "raamonwan@chg.co.th", fullName: "Amonwan Rakau", displayName: "คุณบีม", nickname: "คุณบีม", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T1, productGroup: "CE&Electrical", sdeptCodes: T1_SDEPTS },
  { email: "lenapapath@chg.co.th", fullName: "Napapath Lerdpakdeeporn", displayName: "คุณแคร์", nickname: "คุณแคร์", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T1, productGroup: "Bathware&Fitting", sdeptCodes: T1_SDEPTS },
  { email: "SoNatcha@chg.co.th", fullName: "Natcha Somsawang", displayName: "คุณเอิง", nickname: "คุณเอิง", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T1, productGroup: "Floor&Tile", sdeptCodes: T1_SDEPTS },
  { email: "SaParanee@chg.co.th", fullName: "Paranee Sakthanachanon", displayName: "คุณแพรว", nickname: "คุณแพรว", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T1, productGroup: "Lighting", sdeptCodes: T1_SDEPTS },
  { email: "koworrada@chg.co.th", fullName: "Worrada Kongsangbutr", displayName: "คุณองุ่น", nickname: "คุณองุ่น", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T1, productGroup: "Floor&Tile", sdeptCodes: T1_SDEPTS },
  { email: "tepatcharada@chg.co.th", fullName: "Patcharada Techajaruwit", displayName: "คุณพัด", nickname: "คุณพัด", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T1, productGroup: "CE&Electrical", sdeptCodes: T1_SDEPTS },
  { email: "sathanakrit@chg.co.th", fullName: "Tanakrit Sangtrakulcharoen", displayName: "คุณตั้ม", nickname: "คุณตั้ม", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T1, productGroup: "Lighting", sdeptCodes: T1_SDEPTS },

  // Household & Home decor' & Fashion Lifestyle
  { email: "ViNaparat@chg.co.th", fullName: "Naparat Vichienprakarn", displayName: "คุณกิ่ง", nickname: "คุณกิ่ง", jobTitle: "Global Sourcing Sr.Manager", role: "import", orgLevel: "SR_MGR", teamName: T2, productGroup: "Household & Home Furnishing, Fashion & Beauty, Sport", sdeptCodes: T2_SDEPTS },
  { email: "kaarnakorn@chg.co.th", fullName: "Arnakorn Kantubtim", displayName: "คุณใหม่", nickname: "คุณใหม่", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T2, productGroup: "Toy & Sport", sdeptCodes: T2_SDEPTS },
  { email: "ChuChidapha@chg.co.th", fullName: "Chidapha Chumsaeng", displayName: "คุณออย", nickname: "คุณออย", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T2, productGroup: "Container & Cleaning & Laundry", sdeptCodes: T2_SDEPTS },
  { email: "PoPattarapan@chg.co.th", fullName: "Pattarapan Potising", displayName: "คุณตาล", nickname: "คุณตาล", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T2, productGroup: "Houseware&Dining Ware", sdeptCodes: T2_SDEPTS },
  { email: "RoPiyaorn@chg.co.th", fullName: "Piyaorn Rojkitpanyakul", displayName: "คุณเก๋", nickname: "คุณเก๋", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T2, productGroup: "Fashion & Wall & Floor decor & Towel & Household Chemical", sdeptCodes: T2_SDEPTS },
  { email: "BoSunisa@chg.co.th", fullName: "Sunisa Boriboon", displayName: "คุณตุ๊ก", nickname: "คุณตุ๊ก", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T2, productGroup: "Home Decorative & festive product", sdeptCodes: T2_SDEPTS },
  { email: "chwarumporn@chg.co.th", fullName: "Warumporn Chanchamchoi", displayName: "คุณหวานเย็น", nickname: "คุณหวานเย็น", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T2, productGroup: "Houseware & Dining ware & Container", sdeptCodes: T2_SDEPTS },
  { email: "phRungnari@chg.co.th", fullName: "Rungnari Phaengsomsee", displayName: "คุณนู้ด", nickname: "คุณนู้ด", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T2, productGroup: "Cleaning & Wall & Floor decor & Home Decorative & Towel & Toys & Fashion & Sport", sdeptCodes: T2_SDEPTS },

  // Home Fur, Gardening & Hardware
  { email: "ChKawaree@chg.co.th", fullName: "Kawaree Chaloenlap", displayName: "คุณเก๋", nickname: "คุณเก๋", jobTitle: "Global Sourcing Sr.Manager", role: "import", orgLevel: "SR_MGR", teamName: T3, productGroup: "Home Fur, Gardening and Hardware Product", sdeptCodes: T3_SDEPTS },
  { email: "TaKanitha@chg.co.th", fullName: "Kanitha Tangpongthiti", displayName: "คุณนิด", nickname: "คุณนิด", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T3, productGroup: "Tools", sdeptCodes: T3_SDEPTS },
  { email: "chkusuma@chg.co.th", fullName: "Kusuma Chanthawong", displayName: "คุณปุ้มปุ้ย", nickname: "คุณปุ้มปุ้ย", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T3, productGroup: "Furniture&Garden", sdeptCodes: T3_SDEPTS },
  { email: "prnutsinee@chg.co.th", fullName: "Nutsinee Preechasanongkit", displayName: "คุณเฟิร์น", nickname: "คุณเฟิร์น", jobTitle: "Global Sourcing Team Leader", role: "import", orgLevel: "DM", teamName: T3, productGroup: "Hardware&Tools", sdeptCodes: T3_SDEPTS },
  { email: "SoPanrawee@chg.co.th", fullName: "Panrawee Songsuwan", displayName: "ชมพู่", nickname: "ชมพู่", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T3, productGroup: "Indoor Furniture", sdeptCodes: T3_SDEPTS },
  { email: "pothanyarin@chg.co.th", fullName: "Thanyarin Pornjiratikarn", displayName: "คุณอาร์ต", nickname: "คุณอาร์ต", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T3, productGroup: "Building Material", sdeptCodes: T3_SDEPTS },
  { email: "PiWaraporn@chg.co.th", fullName: "Waraporn Pitaktewa", displayName: "คุณแก้ว", nickname: "คุณแก้ว", jobTitle: "Global Sourcing Manager", role: "import", orgLevel: "DIV", teamName: T3, productGroup: "Hardware", sdeptCodes: T3_SDEPTS },

  // TISI, FDA, ชั่งตวงวัด (All Sdept)
  { email: "ThPhattrawan@chg.co.th", fullName: "Phattrawan Thanupong", displayName: "คุณอ้อม", nickname: "คุณอ้อม", jobTitle: "Procurement Shipping and TISI Management Manager", role: "import", orgLevel: "SR_MGR", teamName: T4, productGroup: "TISI, FDA, ชั่งตวงวัด", sdeptCodes: T4_SDEPTS },
  { email: "WoKriangkrai@chg.co.th", fullName: "Kriangkai Wonghanasue", displayName: "อาร์ม", nickname: "อาร์ม", jobTitle: "TISI Management & Government Coordinator", role: "import", orgLevel: "DM", teamName: T4, productGroup: "TISI, FDA, ชั่งตวงวัด", sdeptCodes: T4_SDEPTS },
  { email: "huathita@chg.co.th", fullName: "Athita Hunprasert", displayName: "คุณใบตอง", nickname: "คุณใบตอง", jobTitle: "TISI Preventive Coordinator", role: "import", orgLevel: "DM", teamName: T4, productGroup: "TISI, FDA, ชั่งตวงวัด", sdeptCodes: T4_SDEPTS },
];

export const SPECIAL_STAFF: StaffMemberDef[] = [
  { email: "BhChodok@chg.co.th", fullName: "Chodok (EVP MDSG)", displayName: "K.Chodok (EVP)", nickname: "คุณต้า", jobTitle: "EVP Merchandising", role: "evp", orgLevel: "EVP", sdeptCodes: [] },
  { email: "photo@chg.co.th", fullName: "Photo Studio Team", displayName: "Photo Team", nickname: "Photo Team", jobTitle: "Product Photographer", role: "photographer", orgLevel: "TEAM", sdeptCodes: [] },
  { email: "mgmt@chg.co.th", fullName: "Executive Management", displayName: "Management", nickname: "Management", jobTitle: "Executive Management", role: "mgmt", orgLevel: "EVP", sdeptCodes: [] },
  { email: "admin@chg.co.th", fullName: "System Administrator", displayName: "Admin", nickname: "Admin", jobTitle: "System Administrator", role: "admin", orgLevel: "EVP", isAdmin: true, sdeptCodes: [] },
];

export const SDEPT_MASTER: SdeptDef[] = [
  { code: 102, name: "Door Material", vpGroup: "Construction", gmDivision: "01 Building Décor" },
  { code: 116, name: "Floor & Wall Decorative Panel", vpGroup: "Construction", gmDivision: "01 Building Décor" },
  { code: 203, name: "Paint", vpGroup: "Construction", gmDivision: "01 Building Décor" },
  { code: 109, name: "Material", vpGroup: "Construction", gmDivision: "02 Building Foundation" },
  { code: 111, name: "Block", vpGroup: "Construction", gmDivision: "02 Building Foundation" },
  { code: 113, name: "Steel Material", vpGroup: "Construction", gmDivision: "02 Building Foundation" },
  { code: 101, name: "Sheet / Board", vpGroup: "Construction", gmDivision: "03 Roofing & Sheet Board" },
  { code: 108, name: "Roofing", vpGroup: "Construction", gmDivision: "03 Roofing & Sheet Board" },
  { code: 110, name: "Gypsum Insulation & Frame", vpGroup: "Construction", gmDivision: "03 Roofing & Sheet Board" },
  { code: 104, name: "Hardware", vpGroup: "System", gmDivision: "04 Hardware & Tools" },
  { code: 105, name: "Door Hardware", vpGroup: "System", gmDivision: "04 Hardware & Tools" },
  { code: 106, name: "Tools", vpGroup: "System", gmDivision: "04 Hardware & Tools" },
  { code: 112, name: "Power Tools Accessories", vpGroup: "System", gmDivision: "04 Hardware & Tools" },
  { code: 107, name: "Automotive", vpGroup: "System", gmDivision: "05 Hardware & Tools" },
  { code: 201, name: "Lighting", vpGroup: "System", gmDivision: "05 Electrical & Lighting" },
  { code: 202, name: "Electrical", vpGroup: "System", gmDivision: "05 Electrical & Lighting" },
  { code: 408, name: "Air Conditioner", vpGroup: "Finishing", gmDivision: "06 Home CE" },
  { code: 411, name: "Fan", vpGroup: "Finishing", gmDivision: "06 Home CE" },
  { code: 409, name: "Small Appliances", vpGroup: "Finishing", gmDivision: "06 Home CE" },
  { code: 412, name: "Refrigerators", vpGroup: "Finishing", gmDivision: "06 Home CE" },
  { code: 413, name: "Washing Machine", vpGroup: "Finishing", gmDivision: "06 Home CE" },
  { code: 410, name: "AV", vpGroup: "Finishing", gmDivision: "06 Home CE" },
  { code: 1015, name: "Sdept 1015", vpGroup: "Finishing", gmDivision: "06 Home CE" },
  { code: 114, name: "Pipe", vpGroup: "Finishing", gmDivision: "07 Plumbing & Agriculture" },
  { code: 406, name: "Agriculture", vpGroup: "Finishing", gmDivision: "07 Plumbing & Agriculture" },
  { code: 204, name: "Pump & Tank", vpGroup: "Finishing", gmDivision: "07 Plumbing & Agriculture" },
  { code: 205, name: "Water Heater / Water Purifier / Valve", vpGroup: "Finishing", gmDivision: "07 Plumbing & Agriculture" },
  { code: 401, name: "Furniture and Outdoor Recreation", vpGroup: "Finishing", gmDivision: "07 Plumbing & Agriculture" },
  { code: 301, name: "Bath Ware", vpGroup: "Projects", gmDivision: "09 Bath & Tile" },
  { code: 302, name: "Bath Fitting", vpGroup: "Projects", gmDivision: "09 Bath & Tile" },
  { code: 306, name: "Floor&Tile", vpGroup: "Projects", gmDivision: "09 Bath & Tile" },
  { code: 307, name: "Laminate/Solid Wood", vpGroup: "Projects", gmDivision: "09 Bath & Tile" },
  { code: 303, name: "Kitchen Appliances/Sinks", vpGroup: "Projects", gmDivision: "10 Kitchen App & Fur" },
  { code: 304, name: "Kitchen Furnitures", vpGroup: "Projects", gmDivision: "10 Kitchen App & Fur" },
  { code: 405, name: "Cleaning & Laundry", vpGroup: "Décor", gmDivision: "11 Houseware & Home Organization" },
  { code: 905, name: "Containers & Organizer", vpGroup: "Décor", gmDivision: "11 Houseware & Home Organization" },
  { code: 807, name: "Household Chemical", vpGroup: "Décor", gmDivision: "11 Houseware & Home Organization" },
  { code: 407, name: "Kitchenware", vpGroup: "Décor", gmDivision: "11 Houseware & Home Organization" },
  { code: 906, name: "Diningware", vpGroup: "Décor", gmDivision: "11 Houseware & Home Organization" },
  { code: 804, name: "Beverage", vpGroup: "Décor", gmDivision: "11 Houseware & Home Organization" },
  { code: 808, name: "OTOP & Community Products", vpGroup: "Décor", gmDivision: "11 Houseware & Home Organization" },
  { code: 402, name: "Bedding", vpGroup: "Décor", gmDivision: "12 Home Textiles & Decor" },
  { code: 902, name: "Bed Linen & Blanket", vpGroup: "Décor", gmDivision: "12 Home Textiles & Decor" },
  { code: 904, name: "Floor & Wall Decorative", vpGroup: "Décor", gmDivision: "12 Home Textiles & Decor" },
  { code: 903, name: "Towel", vpGroup: "Décor", gmDivision: "12 Home Textiles & Decor" },
  { code: 907, name: "Decorative & Gift", vpGroup: "Décor", gmDivision: "12 Home Textiles & Decor" },
];
