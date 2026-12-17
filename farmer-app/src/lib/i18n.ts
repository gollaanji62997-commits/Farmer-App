export type I18nLang = 'en' | 'te'

export type I18nDict = {
  // Commons
  appName: string
  localFarmerMarketplace: string
  login: string
  register: string
  logout: string
  password: string
  email: string
  fullName: string
  mobileNumber: string
  confirmPassword: string
  termsAndConditions: string
  privacyPolicy: string
  forgotPassword: string
  quickDemoAccess: string
  welcomeBack: string
  signInToYourAccount: string
  createAccount: string
  joinOurCommunity: string
  invalidEmailOrPassword: string
  emailAlreadyExistsOrRegistrationFailed: string
  pleaseAgreeToTerms: string
  passwordsDoNotMatch: string
  passwordMustBeAtLeast6Chars: string
  signingIn: string
  creatingAccount: string
  loginWithGoogle: string
  googleLoginComingSoon: string
  dontHaveAccount: string
  alreadyHaveAccount: string
  loading: string

  // Role selection
  imABuyer: string
  imAFarmer: string
  adminAccess: string
  browseAndPurchase: string
  sellYourProduce: string
  manageThePlatform: string
  shopNow: string
  startSelling: string
  adminLogin: string

  // Home hero
  freshProduceDirectFromFarmers: string
  connectWithLocalFarmers: string
  fromFarmToTable: string
  startShopping: string
  sellYourProducts: string
  joinOurCommunityHeading: string
  chooseHowToJoin: string

  // Features
  organicHeading: string
  organicDesc: string
  fastDeliveryHeading: string
  fastDeliveryDesc: string
  qualityAssuredHeading: string
  qualityAssuredDesc: string

  // Nav / sidebar
  dashboard: string
  myProfile: string
  myProducts: string
  orders: string
  payments: string
  messages: string
  reports: string
  cropAdvisory: string
  weather: string
  settings: string
  marketplace: string
  orderHistory: string
  myReviews: string
  users: string
  productManagement: string
  manageOrders: string
  analytics: string

  // Farmer products
  manageProductInventory: string
  addProduct: string
  productName: string
  description: string
  category: string
  unit: string
  price: string
  stock: string
  editProduct: string
  addNewProduct: string
  updateProduct: string
  searchProducts: string
  perUnit: string
  stockCount: string
  noProductsFound: string
  vegetableCategory: string
  fruitCategory: string
  dairyCategory: string
  grainsCategory: string
  honeyCategory: string
  herbsCategory: string
  otherCategory: string

  // Farmer orders
  orderManagement: string
  manageAndFulfillOrders: string
  newOrders: string
  processing: string
  shipped: string
  delivered: string
  orderDetails: string
  customer: string
  deliveryAddress: string
  items: string
  total: string
  trackingId: string
  acceptOrder: string
  markAsDispatched: string
  markAsShipped: string
  markAsDelivered: string
  itemQuantity: string

  // Buyer marketplace
  discoverFreshProduce: string
  allCategories: string
  priceRange: string
  sortBy: string
  topRated: string
  priceLowToHigh: string
  priceHighToLow: string
  newestFirst: string
  addToCart: string
  outOfStock: string
  organicBadge: string
  noProductsMatching: string

  // Buyer orders
  myOrders: string
  trackAndManageOrders: string
  allStatus: string
  pending: string
  confirmed: string
  dispatched: string
  cancelled: string
  searchOrders: string
  qty: string
  writeReview: string
  rating: string
  yourReview: string
  submitReview: string
  shareYourExperience: string

  // Status badges
  statusPending: string
  statusConfirmed: string
  statusDispatched: string
  statusDelivered: string
  statusCancelled: string

  // Common form / actions
  save: string
  cancel: string
  delete: string
  edit: string
  remove: string
  change: string
  close: string
  confirm: string
  back: string
  next: string
  submit: string
  select: string
  uploadPhoto: string
  attachPhotoOptional: string
  changePhoto: string
  removePhoto: string
  noPhotoSelected: string

  // Admin
  adminDashboard: string
  platformOverview: string
  totalUsers: string
  totalProducts: string
  totalOrders: string
  totalRevenue: string
  recentActivity: string
  pendingApprovals: string
  approve: string
  reject: string
  manageUsers: string
  manageProducts: string
  manageAllOrders: string
  newOrderPlaced: string
  newFarmerRegistered: string
  productFlagged: string
  orderDelivered: string
  userReport: string
  reviewAndModerateProducts: string
  productDetails: string
  farmer: string
  categoryLabel: string
  listed: string
  status: string
  searchProductsAdmin: string
  searchOrdersAdmin: string
  monitorAndManageOrders: string

  // Auth session
  farmerAccount: string
  buyerAccount: string
  adminAccount: string
  signOut: string

  // Language switcher
  english: string
  telugu: string
  language: string
  languageSwitchingNote: string

  // Not found / empty
  noData: string
  errorLoadingData: string
}

export const en: I18nDict = {
  appName: 'FreshFarm',
  localFarmerMarketplace: 'Local Farmer Marketplace',
  login: 'Login',
  register: 'Register',
  logout: 'Logout',
  password: 'Password',
  email: 'Email',
  fullName: 'Full Name',
  mobileNumber: 'Mobile Number',
  confirmPassword: 'Confirm Password',
  termsAndConditions: 'Terms & Conditions',
  privacyPolicy: 'Privacy Policy',
  forgotPassword: 'Forgot Password?',
  quickDemoAccess: 'Quick Demo Access',
  welcomeBack: 'Welcome Back',
  signInToYourAccount: 'Sign in to your account',
  createAccount: 'Create Account',
  joinOurCommunity: 'Join Our Community',
  invalidEmailOrPassword: 'Invalid email or password',
  emailAlreadyExistsOrRegistrationFailed: 'Email already exists or registration failed',
  pleaseAgreeToTerms: 'Please agree to the Terms & Conditions',
  passwordsDoNotMatch: 'Passwords do not match',
  passwordMustBeAtLeast6Chars: 'Password must be at least 6 characters',
  signingIn: 'Signing in...',
  creatingAccount: 'Creating account...',
  loginWithGoogle: 'Login with Google',
  googleLoginComingSoon: 'Google login coming soon!',
  dontHaveAccount: "Don't have an account?",
  alreadyHaveAccount: 'Already have an account?',
  loading: 'Loading...',
  imABuyer: "I'm a Buyer",
  imAFarmer: "I'm a Farmer",
  adminAccess: 'Admin Access',
  browseAndPurchase: 'Browse and purchase fresh produce from local farmers',
  sellYourProduce: 'Sell your fresh produce directly to customers',
  manageThePlatform: 'Manage the platform and oversee operations',
  shopNow: 'Shop Now',
  startSelling: 'Start Selling',
  adminLogin: 'Admin Login',
  freshProduceDirectFromFarmers: 'Fresh Produce, Direct from Farmers',
  connectWithLocalFarmers: 'Connect with local farmers, buy fresh organic produce, and support your community. From farm to table in just a few clicks.',
  fromFarmToTable: 'From farm to table in just a few clicks.',
  startShopping: 'Start Shopping',
  sellYourProducts: 'Sell Your Products',
  joinOurCommunityHeading: 'Join Our Community',
  chooseHowToJoin: 'Choose how you want to be part of FreshFarm',
  organicHeading: '100% Organic',
  organicDesc: 'All products are sourced directly from verified local farmers who practice sustainable agriculture.',
  fastDeliveryHeading: 'Fast Delivery',
  fastDeliveryDesc: 'Get your fresh produce delivered to your doorstep within 24-48 hours of harvest.',
  qualityAssuredHeading: 'Quality Assured',
  qualityAssuredDesc: 'Read reviews from other customers and buy with confidence from trusted farmers.',
  dashboard: 'Dashboard',
  myProfile: 'My Profile',
  myProducts: 'My Products',
  orders: 'Orders',
  payments: 'Payments',
  messages: 'Messages',
  reports: 'Reports',
  cropAdvisory: 'Crop Advisory',
  weather: 'Weather',
  settings: 'Settings',
  marketplace: 'Marketplace',
  orderHistory: 'Order History',
  myReviews: 'My Reviews',
  users: 'Users',
  productManagement: 'Product Management',
  manageOrders: 'Manage Orders',
  analytics: 'Analytics',
  manageProductInventory: 'Manage your product inventory',
  addProduct: 'Add Product',
  productName: 'Product Name',
  description: 'Description',
  category: 'Category',
  unit: 'Unit',
  price: 'Price',
  stock: 'Stock',
  editProduct: 'Edit Product',
  addNewProduct: 'Add New Product',
  updateProduct: 'Update Product',
  searchProducts: 'Search products...',
  perUnit: 'per',
  stockCount: 'Stock:',
  noProductsFound: 'No products found matching your criteria.',
  vegetableCategory: 'Vegetables',
  fruitCategory: 'Fruits',
  dairyCategory: 'Dairy & Eggs',
  grainsCategory: 'Grains & Bread',
  honeyCategory: 'Honey & Preserves',
  herbsCategory: 'Fresh Herbs',
  otherCategory: 'Other',
  orderManagement: 'Order Management',
  manageAndFulfillOrders: 'Manage and fulfill customer orders',
  newOrders: 'New Orders',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  orderDetails: 'Order Details',
  customer: 'Customer',
  deliveryAddress: 'Delivery Address',
  items: 'Items',
  total: 'Total',
  trackingId: 'Tracking ID',
  acceptOrder: 'Accept Order',
  markAsDispatched: 'Mark Dispatched',
  markAsShipped: 'Mark as Shipped',
  markAsDelivered: 'Mark as Delivered',
  itemQuantity: 'item(s)',
  discoverFreshProduce: 'Discover fresh produce from local farmers',
  allCategories: 'All Categories',
  priceRange: 'Price Range',
  sortBy: 'Sort By',
  topRated: 'Top Rated',
  priceLowToHigh: 'Price: Low to High',
  priceHighToLow: 'Price: High to Low',
  newestFirst: 'Newest First',
  addToCart: 'Add to Cart',
  outOfStock: 'Out of Stock',
  organicBadge: 'Organic',
  noProductsMatching: 'No products found matching your criteria.',
  myOrders: 'My Orders',
  trackAndManageOrders: 'Track and manage your orders',
  allStatus: 'All Status',
  pending: 'Pending',
  confirmed: 'Confirmed',
  dispatched: 'Dispatched',
  cancelled: 'Cancelled',
  searchOrders: 'Search orders...',
  qty: 'qty',
  writeReview: 'Write Review',
  rating: 'Rating',
  yourReview: 'Your Review',
  submitReview: 'Submit Review',
  shareYourExperience: 'Share your experience...',
  statusPending: 'Pending',
  statusConfirmed: 'Confirmed',
  statusDispatched: 'Dispatched',
  statusDelivered: 'Delivered',
  statusCancelled: 'Cancelled',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  remove: 'Remove',
  change: 'Change',
  close: 'Close',
  confirm: 'Confirm',
  back: 'Back',
  next: 'Next',
  submit: 'Submit',
  select: 'Select',
  uploadPhoto: 'Upload Photo',
  attachPhotoOptional: 'Attach Photo (Optional)',
  changePhoto: 'Change Photo',
  removePhoto: 'Remove Photo',
  noPhotoSelected: 'No photo selected',
  adminDashboard: 'Admin Dashboard',
  platformOverview: 'Platform overview and management',
  totalUsers: 'Total Users',
  totalProducts: 'Total Products',
  totalOrders: 'Total Orders',
  totalRevenue: 'Total Revenue',
  recentActivity: 'Recent Activity',
  pendingApprovals: 'Pending Approvals',
  approve: 'Approve',
  reject: 'Reject',
  manageUsers: 'Manage Users',
  manageProducts: 'Manage Products',
  manageAllOrders: 'Manage Orders',
  newOrderPlaced: 'New order placed',
  newFarmerRegistered: 'New farmer registered',
  productFlagged: 'Product flagged',
  orderDelivered: 'Order delivered',
  userReport: 'User report',
  reviewAndModerateProducts: 'Review and moderate products',
  productDetails: 'Product Details',
  farmer: 'Farmer',
  categoryLabel: 'Category',
  listed: 'Listed',
  status: 'Status',
  searchProductsAdmin: 'Search products...',
  searchOrdersAdmin: 'Search orders...',
  monitorAndManageOrders: 'Monitor and manage all platform orders',
  farmerAccount: 'Farmer Account',
  buyerAccount: 'Buyer Account',
  adminAccount: 'Admin Account',
  signOut: 'Sign Out',
  english: 'English',
  telugu: 'తెలుగు',
  language: 'Language',
  languageSwitchingNote: 'Language switched',
  noData: 'No data',
  errorLoadingData: 'Error loading data',
}

export const te: I18nDict = {
  appName: 'ఫ్రెష్‌ఫార్మ్',
  localFarmerMarketplace: 'స్థానిక రైతు మార్కెట్‌ప్లేస్',
  login: 'లాగిన్',
  register: 'నమోదు',
  logout: 'లాగ్ అవ్వండి',
  password: 'సంకేత పదం',
  email: 'ఇమెయిల్',
  fullName: 'పూర్తి పేరు',
  mobileNumber: 'మొబైల్ సంఖ్య',
  confirmPassword: 'సంకేత పదాన్ని ధృవీకరించు',
  termsAndConditions: 'షరతులు మరియు షరతులు',
  privacyPolicy: 'గోప్యతా విధానం',
  forgotPassword: 'సంకేత పదం మర్చిపోండా?',
  quickDemoAccess: 'త్వరగతిగా డెమో యాక్సెస్',
  welcomeBack: 'మళ్లీ స్వాగతం',
  signInToYourAccount: 'మీ ఖాతాకు సైన్ ఇన్ చేసుకోండి',
  createAccount: 'ఖాతాను సృష్టించండి',
  joinOurCommunity: 'మా సంఘంలో చేరండి',
  invalidEmailOrPassword: 'చెల్లని ఇమెయిల్ లేదా సంకేత పదం',
  emailAlreadyExistsOrRegistrationFailed: 'ఇమెయిల్ ఇప్పటికే ఉంది లేదా నమోదు విఫలమైంది',
  pleaseAgreeToTerms: 'షరతులు మరియు షరతులకు అంగీకరించండి',
  passwordsDoNotMatch: 'సంకేత పదాలు సరిపోలవు',
  passwordMustBeAtLeast6Chars: 'సంకేత పదం కనీసం 6 అక్షరాలు ఉండాలి',
  signingIn: 'సైన్ ఇన్ అవుతోంది...',
  creatingAccount: 'ఖాతాను సృష్టిస్తోంది...',
  loginWithGoogle: 'గూగుల్‌తో లాగిన్ చేయండి',
  googleLoginComingSoon: 'గూగుల్ లాగిన్ సిసిగా వస్తోంది!',
  dontHaveAccount: 'ఖాతా లేదా?',
  alreadyHaveAccount: 'ఇప్పటికే ఖాతా ఉందా?',
  loading: 'లోడ్ అవుతోంది...',
  imABuyer: 'నేను కొనుగోసుదారుడు',
  imAFarmer: 'నేను రైతుడు',
  adminAccess: 'అడ్మిన్ యాక్సెస్',
  browseAndPurchase: 'స్థానిక రైతులచే సేకరించిన తాజా మర్రిపండ్లను వీక్షించి కొనుగోలు చేయండి',
  sellYourProduce: 'మీ తాజా పండ్లను నేరుగా వినియోగదారులకు అమ్మండి',
  manageThePlatform: 'వేదికను నిర్వహించండి మరియు కార్యకలాపాలను పర్యవేక్షించండి',
  shopNow: 'ఇప్పుడే షాప్ చేయండి',
  startSelling: 'అమ్మకం ప్రారంభించండి',
  adminLogin: 'అడ్మిన్ లాగిన్',
  freshProduceDirectFromFarmers: 'తాజా పండ్లు, రైతులచే నేరుగా',
  connectWithLocalFarmers: 'స్థానిక రైతులతో కనెక్ట్ అయి, తాజా ఓర్గానిక్ పండ్లను కొనుగోలు చేసి, మీ సమాజానికి మద్దతు ఇవ్వండి. ఫార్మ్ నుండి టేబుల్ వరకు కేవలం కొన్ని క్లిక్స్.',
  fromFarmToTable: 'ఫార్మ్ నుండి టేబుల్ వరకు కేవలం కొన్ని క్లిక్స్.',
  startShopping: 'షాపింగ్ ప్రారంభించండి',
  sellYourProducts: 'మీ ఉత్పత్తులను అమ్మండి',
  joinOurCommunityHeading: 'మా సంఘంలో చేరండి',
  chooseHowToJoin: 'ఫ్రెష్‌ఫార్మ్‌లో భాగం ఎలా అవ్వాలో ఎంచుకోండి',
  organicHeading: '100% ఓర్గానిక్',
  organicDesc: 'అన్ని ఉత్పత్తులు సస్టెయినెబుల్ వ్యవసాయం పాటించే నిర్ధారిత స్థానిక రైతులచే సేకరించబడతాయి.',
  fastDeliveryHeading: 'తొండపాటి డెలివరీ',
  fastDeliveryDesc: '�సాగు నుండి 24-48 గంటలలో మీ దగ్గరకు తాజా పండ్లను డెలివర్ చేయబడతాయి.',
  qualityAssuredHeading: 'నాణ్యత హామీ',
  qualityAssuredDesc: 'ఇతర వినియోగదారుల విమర్శనలు చదువుతూ, నమ్మకమైన రైతుల నుండి ఆత్మవిశ్వాసంతో కొనుగోలు చేయండి.',
  dashboard: 'డాష్‌బోర్డ్',
  myProfile: 'మా ప్రొఫైల్',
  myProducts: 'మా ఉత్పత్తులు',
  orders: 'ఆర్డర్లు',
  payments: 'చెల్లింపులు',
  messages: 'సందేశాలు',
  reports: 'నివేదికలు',
  cropAdvisory: 'పంట సలహా',
  weather: 'వాతావరణం',
  settings: 'సెట్టింగ్స్',
  marketplace: 'మార్కెట్‌ప్లేస్',
  orderHistory: 'ఆర్డర్ చరిత్ర',
  myReviews: 'మా విమర్శనలు',
  users: 'వాడకీదారులు',
  productManagement: 'ఉత్పత్తి నిర్వహణ',
  manageOrders: 'ఆర్డర్లను నిర్వహించండి',
  analytics: 'విశ్లేషణ',
  manageProductInventory: 'మీ ఉత్పత్తి ఇన్వెంటరీని నిర్వహించండి',
  addProduct: 'ఉత్పత్తిని చేర్చండి',
  productName: 'ఉత్పత్తి పేరు',
  description: 'వివరణ',
  category: 'వర్గం',
  unit: 'యూనిట్',
  price: 'ధర',
  stock: 'స్టాక్',
  editProduct: 'ఉత్పత్తిని సవరించండి',
  addNewProduct: 'కొత్త ఉత్పత్తిని చేర్చండి',
  updateProduct: 'ఉత్పత్తిని నవీకరించండి',
  searchProducts: 'ఉత్పత్తులను శోధించండి...',
  perUnit: 'ప్రతి',
  stockCount: 'స్టాక్:',
  noProductsFound: 'మీ ప్రకారం కలిగి ఉన్న ఉత్పత్తులు ఏమీ లేవు.',
  vegetableCategory: 'కూరగడలు',
  fruitCategory: 'పండ్లు',
  dairyCategory: 'పాల ఉత్పత్తులు',
  grainsCategory: 'పిండి పదార్థాలు',
  honeyCategory: 'తేనె మరియు ప్రిజర్వెస్',
  herbsCategory: 'తాజా మొక్కజాలం',
  otherCategory: 'ఇతర',
  orderManagement: 'ఆర్డర్ నిర్వహణ',
  manageAndFulfillOrders: 'కొనుగోలు ఆర్డర్లను నిర్వహించి పూర్తి చేయండి',
  newOrders: 'కొత్త ఆర్డర్లు',
  processing: 'ప్రాసెసింగ్',
  shipped: 'పంపిణీ అయ్యింది',
  delivered: 'డెలివరీ అయ్యింది',
  orderDetails: 'ఆర్డర్ వివరాలు',
  customer: 'కస్టమర్',
  deliveryAddress: 'డెలివరీ చిరునామా',
  items: 'వస్తువులు',
  total: 'మొత్తం',
  trackingId: 'ట్రాకింగ్ ID',
  acceptOrder: 'ఆర్డర్ అంగీకరించండి',
  markAsDispatched: 'డిస్పాచ్చర్ చేసినట్లు గుర్తు పెట్టండి',
  markAsShipped: 'షిప్ చేసినట్లు గుర్తు పెట్టండి',
  markAsDelivered: 'డెలివరీ అయిందని గుర్తించండి',
  itemQuantity: 'వస్తువు(లు)',
  discoverFreshProduce: 'స్థానిక రైతులచే సేకరించిన తాజా పండ్లను కనుగొనండి',
  allCategories: 'అన్ని వర్గాలు',
  priceRange: 'ధర పరిధి',
  sortBy: 'క్రమం ప్రకారం',
  topRated: 'అత్యుత్తమ రేటింగ్',
  priceLowToHigh: 'ధర: తక్కి నుండి ఎక్కు',
  priceHighToLow: 'ధర: ఎక్కు నుండి తక్కి',
  newestFirst: 'కొత్తవాటి మొదట',
  addToCart: 'కార్టుకు చేర్చండి',
  outOfStock: 'స్టాక్ లేదు',
  organicBadge: 'ఓర్గానిక్',
  noProductsMatching: 'మీ ప్రకారం కలిగి ఉన్న ఉత్పత్తులు ఏమీ లేవు.',
  myOrders: 'మా ఆర్డర్లు',
  trackAndManageOrders: 'మీ ఆర్డర్లను ట్రాక్ చేసి నిర్వహించండి',
  allStatus: 'అన్ని స్థితి',
  pending: 'అమలు లోపించింది',
  confirmed: 'ధృవీకరించబడింది',
  dispatched: 'డిస్పాచ్చర్ అయ్యింది',
  cancelled: 'రద్దు చేయబడింది',
  searchOrders: 'ఆర్డర్లను శోధించండి...',
  qty: 'పరిమాణం',
  writeReview: 'విమర్శన రాయండి',
  rating: 'రేటింగ్',
  yourReview: 'మీ విమర్శన',
  submitReview: 'విమర్శనను సమర్పించండి',
  shareYourExperience: 'మీ అనుభవాన్ని పంచుకోండి...',
  statusPending: 'అమలు లోపించింది',
  statusConfirmed: 'ధృవీకరించబడింది',
  statusDispatched: 'డిస్పాచ్చర్ అయ్యింది',
  statusDelivered: 'డెలివరీ అయ్యింది',
  statusCancelled: 'రద్దు చేయబడింది',
  save: 'సేవ్ చేయండి',
  cancel: 'రద్దు చేయండి',
  delete: 'తొలగించండి',
  edit: 'సవరించండి',
  remove: 'తొలగించండి',
  change: 'మార్చండి',
  close: 'మూసివేయండి',
  confirm: 'ధృవీకరించండి',
  back: 'వెనుకకు',
  next: 'తర్వాత',
  submit: 'సమర్పించండి',
  select: 'ఎంచుకోండి',
  uploadPhoto: 'ఫొటోను అప్‌లోడ్ చేయండి',
  attachPhotoOptional: 'ఫొటోను జోడించండి (ఐచ్ఛికం)',
  changePhoto: 'ఫొటోను మార్చండి',
  removePhoto: 'ఫొటోను తొలగించండి',
  noPhotoSelected: 'ఏ ఫొటో ఎంచుకోలేదు',
  adminDashboard: 'అడ్మిన్ డాష్‌బోర్డ్',
  platformOverview: 'వేదికా పరిశీలన మరియు నిర్వహణ',
  totalUsers: 'మొత్తం వాడకీదారులు',
  totalProducts: 'మొత్తం ఉత్పత్తులు',
  totalOrders: 'మొత్తం ఆర్డర్లు',
  totalRevenue: 'మొత్తం రాబడి',
  recentActivity: 'ఇటీవల కార్యకలాపం',
  pendingApprovals: 'కాయోలు ఇస్తున్న అనుమతులు',
  approve: 'అనుమతించండి',
  reject: 'తిరస్కరించండి',
  manageUsers: 'వాడకీదారులను నిర్వహించండి',
  manageProducts: 'ఉత్పత్తులను నిర్వహించండి',
  manageAllOrders: 'ఆర్డర్లను నిర్వహించండి',
  newOrderPlaced: 'కొత్త ఆర్డర్ వేయబడింది',
  newFarmerRegistered: 'కొత్త రైతు నమోదు చేశాడు',
  productFlagged: 'ఉత్పత్తి ఫ్లాగ్ చేయబడింది',
  orderDelivered: 'ఆర్డర్ డెలివరీ అయ్యింది',
  userReport: 'వాడకీదారు సందేశం',
  reviewAndModerateProducts: 'ఉత్పత్తులను పర్యవేక్షించి మోడరేట్ చేయండి',
  productDetails: 'ఉత్పత్తి వివరాలు',
  farmer: 'రైతు',
  categoryLabel: 'వర్గం',
  listed: 'జాబితా చేయబడింది',
  status: 'స్థితి',
  searchProductsAdmin: 'ఉత్పత్తులను శోధించండి...',
  searchOrdersAdmin: 'ఆర్డర్లను శోధించండి...',
  monitorAndManageOrders: 'అన్ని వేదికా ఆర్డర్లను పర్యవేక్షించి నిర్వహించండి',
  farmerAccount: 'రైతు ఖాతా',
  buyerAccount: 'కొనుగోసుదారు ఖాతా',
  adminAccount: 'అడ్మిన్ ఖాతా',
  signOut: 'సైన్ అవ్వండి',
  english: 'English',
  telugu: 'తెలుగు',
  language: 'భాష',
  languageSwitchingNote: 'భాష మార్చబడింది',
  noData: 'డేటా లేదు',
  errorLoadingData: 'డేటా లోడ్ అవ్వడంలో పొరపాటు',
}