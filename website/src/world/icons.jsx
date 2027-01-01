// startsy world: the icons of the game (founder, 2026-12-25: "use proper icons"). One set, Lucide, the same thin lines as in the rest
// of startsy; the few things Lucide doesn't have are drawn here on the same grid with the same line. Pixels are only in the pictures.
import {
  Activity, AirVent, AlarmClock, Angry, Anvil, Apple, ArrowLeft, ArrowLeftRight, Banknote, Bath, BatteryCharging, BedDouble, Bell, Bird, Bone, BookOpen, Bot, Brain, BriefcaseBusiness, Brush, Building2, Bus, Camera,
  CarTaxiFront, Cat, ChartNoAxesColumnIncreasing, Check, ChevronDown, ChevronRight, ChevronsUpDown, Clapperboard, Clock, Cloud, CloudFog, CloudRain, Coffee, CookingPot, Copy, Cpu, CreditCard, Croissant, Crown, CupSoda, Droplet, Dumbbell, Earth,
  Eye, Factory, FileText, FileUser, Flag, Flame, FlaskConical, Funnel, Gamepad2, Gem, Gift, Guitar, Hand, Handshake, Heart, History, House, IdCard, Info, KeyRound, Landmark, Laptop, Layers, Leaf, Lightbulb, Link,
  Lock, Mail, Map, MapPin, Megaphone, Menu, MessageCircleHeart, MicVocal, Milk, Minus, Moon, Newspaper, Orbit, Package, PackageCheck, PartyPopper, PawPrint, Pencil, Pill, Plane, Plug, PlugZap, Plus, Popcorn, Presentation, Printer,
  Projector, QrCode, Refrigerator, Rocket, RotateCcw, Route, Satellite, Scale, Scissors, Search, Send, Server, Settings, Share2, Shield, Shirt, ShoppingBag, ShoppingBasket, SlidersHorizontal, Smartphone, Smile, Snowflake, Soup, SprayCan,
  Sprout, Stamp, Star, Stethoscope, Store, Sun, Tag, TestTube, Theater, Thermometer, ThermometerSun, Ticket, Toilet, Tornado, TrainFront, TrendingDown, TrendingUp, TriangleAlert, Trophy, Truck, Umbrella,
  University, UserRound, UsersRound, UtensilsCrossed, UtilityPole, Vault, Vibrate, Video, Volleyball, Volume2, Warehouse, Waves, Wheat, Wifi, WifiOff, Wrench, X, Zap, ZapOff, createLucideIcon, Film, Anchor, Dices, Palette,
} from 'lucide-react'

const own = (name, ...parts) => createLucideIcon(name, parts.map(([tag, a], i) => [tag, { ...a, key: String(i) }]))
const p = (d) => ['path', { d }], c = (cx, cy, r) => ['circle', { cx, cy, r }], b = (x, y, width, height, rx = 2) => ['rect', { x, y, width, height, rx }]
const Sneaker = own('sneaker', p('M3 7v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2c0-2-1.4-2.8-3.4-3.3L14 11.5 10.5 7C9.5 8.3 7.5 8.7 6 8z'), p('M3 14.5h17.6'), p('m10.8 11.3 1.7-1.6'), p('m13.4 12.6 1.5-1.5'))
const Socks = own('sock', p('M9 3h7v9a4 4 0 0 1-1.2 2.8l-4.3 4.3a3 3 0 0 1-4.3-4.3L9 12z'), p('M9 7h7'))
const Drone = own('drone', b(9, 10, 6, 5, 1.5), p('M9.5 10.5 6.5 7.5'), p('m14.5 10.5 3-3'), p('m9.5 14.5-3 3'), p('m14.5 14.5 3 3'), c(5, 6, 2), c(19, 6, 2), c(5, 19, 2), c(19, 19, 2))
const Rickshaw = own('rickshaw', p('M4.5 17H3v-8a4 4 0 0 1 4-4h7l6 7v5h-1'), p('M13 5v7h7'), p('M3 12h10'), p('M9 17h6'), c(6.75, 17.5, 2), c(17, 17.5, 2))
const AirTaxi = own('air-taxi', p('M4 4h14'), p('M11 4v4'), p('M7 8h7a6 6 0 0 1 6 6 2 2 0 0 1-2 2H8a4 4 0 0 1-4-4v-1a3 3 0 0 1 3-3z'), p('M13 8v5h6.8'), p('M6 20h12'), p('M9 16v4'), p('M15 16v4'))
const Balloon = own('balloon', p('M12 3a6 6 0 0 1 6 6c0 3.5-3 7.5-6 7.5S6 12.5 6 9a6 6 0 0 1 6-6z'), p('M12 16.5V21'), p('M10 19h4'))
const Mushroom = own('mushroom', p('M3 12a9 8 0 0 1 18 0c0 1-.8 1.5-1.8 1.5H4.8C3.8 13.5 3 13 3 12z'), p('M9.5 13.5V18a2.5 2.5 0 0 0 5 0v-4.5'), p('M8.5 9h.01'), p('M13 7.5h.01'), p('M16.5 10h.01'))
const Cricket = own('cricket', p('m13.5 3.5 5 5-9.3 9.3a2 2 0 0 1-2.8 0l-2.2-2.2a2 2 0 0 1 0-2.8z'), p('m16 6 4-4'), p('m11 6 5 5'), c(18.5, 18, 2.5))
const Hoarding = own('hoarding', b(2, 4, 20, 10), p('M7 14v6'), p('M17 14v6'), p('M6 9h7'))
const Poster = own('poster', b(5, 3, 14, 18), p('M9 8h6'), p('M9 12h6'), p('M9 16h3'))
const Balm = own('balm', b(7.5, 12, 9, 9), p('M9.5 12V6.5l5-3V12'))
const Bottle = own('bottle', p('M10 2h4'), p('M10.5 2v4L8 9v11a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9l-2.5-3V2'), p('M8 14h8'))
const Model = own('model-rocket', p('M12 2c2.6 2 4 5 4 8.5V17H8v-6.5C8 7 9.4 4 12 2z'), p('M8 12.5 5 16v3l3-1.5'), p('m16 12.5 3 3.5v3l-3-1.5'), p('M12 20v2'), c(12, 9.5, 1.5))
const Panel = own('panel', p('M5.5 4h13l3 11h-19z'), p('M4.2 9.5h15.6'), p('M12 4v11'), p('M12 15v5'), p('M8 20h8'))
const Lantern = own('lantern', p('M12 2v2'), p('m8 8 1-4h6l1 4'), b(7, 8, 10, 9), p('M12 11v3'), p('M6 21h12'), p('M8 17v4'), p('M16 17v4'))
const Scooter = own('scooter', c(6, 18, 2.5), c(18.5, 18, 2.5), p('M14 4h2.5l2 11.5'), p('M8.5 18H12c.4-2.6 2-4.6 4.6-5.4'), p('M3 13.5A3.5 3.5 0 0 1 6.5 10H11v3'), b(3, 4, 6, 6, 1))
const Broom = own('broom', p('m20 3-7.5 8'), p('m9.5 8.5 6 6'), p('M9.5 8.5C6 9.5 4 13 3 20c7-1 10.5-3 12.5-5.5'), p('m7.5 14 2.5 3'))
const Can = own('can', b(6, 3, 12, 18, 3), p('M6 7.5h12'), p('M6 16.5h12'), p('M11 5.2h2'))
const Bar = own('bar', b(6, 3, 12, 18), p('M12 3v18'), p('M6 9h12'), p('M6 15h12'))
const Collar = own('collar', p('M5 8.5a7 5 0 1 0 14 0 7 5 0 1 0-14 0z'), p('M12 13.5V15'), c(12, 18, 3))
const Paddle = own('paddle', b(6, 2, 10, 12, 4), p('M6.5 11h9'), p('M11 14v7'), c(19, 18.5, 2))
const Cow = own('cow', p('M7 7.5C4.5 7.5 3 6.5 3 4c1.5 1.2 3 1 5 1h8c2 0 3.5.2 5-1 0 2.5-1.5 3.5-4 3.5'), p('M7 7v5l2 3v3a3 3 0 0 0 6 0v-3l2-3V7'), p('M10 10.5h.01'), p('M14 10.5h.01'), p('M11 18h2'))

const ICON = {
  ac: AirVent, airtaxi: AirTaxi, alarm: AlarmClock, alert: TriangleAlert, angry: Angry, bag: ShoppingBag, ball: Volleyball, balloon: Balloon, balm: Balm, bank: Landmark, bar: Bar, basket: ShoppingBasket, bath: Bath,
  battery: BatteryCharging, bell: Bell, bill: Banknote, bills: Banknote, bird: Bird, biryani: Soup, blackout: ZapOff, blood: Droplet, bolt: Zap, bone: Bone, book: BookOpen, bottle: Bottle, box: Package, brain: Brain,
  broom: Broom, brush: Brush, bulb: Lightbulb, bun: Croissant, bus: Bus, buzz: Vibrate, cab: CarTaxiFront, cafe: Store, camera: Camera, campus: University, can: Can, capsule: Orbit, card: CreditCard,
  case: BriefcaseBusiness, cat: Cat, chai: Coffee, charger: PlugZap, chart: ChartNoAxesColumnIncreasing, chip: Cpu, chips: Popcorn, city: Building2, clap: Clapperboard, class: Presentation, clinic: Stethoscope,
  clock: Clock, close: X, cloud: Cloud, collar: Collar, copy: Copy, cow: Cow, cream: SprayCan, creators: Video, cricket: Cricket, crow: Bird, crown: Crown, cup: CupSoda, cyclone: Tornado,
  down: TrendingDown, open: ChevronDown, choose: ChevronsUpDown, menu: Menu, filter: SlidersHorizontal, log: History, drone: Drone, drop: Flame, dumbbell: Dumbbell, epidemic: Thermometer, eye: Eye, file: FileText, flag: Flag, flame: Flame, flood: Waves, fog: CloudFog, fridge: Refrigerator, fruit: Apple,
  funnel: Funnel, gamepad: Gamepad2, gear: Settings, gift: Gift, grain: Wheat, greenhouse: Warehouse, grid: UtilityPole, guitar: Guitar, hand: Hand, heart: Heart, hoardings: Hoarding, hologram: Projector,
  horn: Megaphone, hostel: BedDouble, hot: ThermometerSun, house: House, idcard: IdCard, info: Info, key: KeyRound, kit: TestTube, lamp: PartyPopper, lantern: Lantern, laptop: Laptop, leaf: Leaf, left: ArrowLeft,
  letter: Mail, link: Link, lock: Lock, loo: Toilet, map: Map, metal: Anvil, mic: MicVocal, milk: Milk, minus: Minus, model: Model, moon: Moon, mushroom: Mushroom, news: Newspaper, offline: WifiOff,
  pack: PackageCheck, paddle: Paddle, panel: Panel, paper: FileUser, paw: PawPrint, pen: Pencil, people: UsersRound, person: UserRound, phone: Smartphone, pill: Pill, pin: MapPin, plane: Plane, plant: Factory,
  plug: Plug, plus: Plus, posters: Poster, pot: CookingPot, press: Newspaper, printer: Printer, qr: QrCode, quake: Activity, rain: CloudRain, rickshaw: Rickshaw, right: ChevronRight, ring: Gem, road: Route, robot: Bot,
  anchor: Anchor, gem: Gem, dice: Dices, palette: Palette, film: Film, rocket: Rocket, sachet: Sun, safe: Vault, satellite: Satellite, scale: Scale, scissors: Scissors, scooter: Scooter, search: Search, seed: Sprout, seminars: Presentation, send: Send, serum: FlaskConical,
  server: Server, shake: Handshake, share: Share2, shield: Shield, shop: Store, skin: Shirt, smile: Smile, sneaker: Sneaker, snow: Snowflake, social: MessageCircleHeart, sock: Socks, soil: Layers, sound: Volume2,
  stage: Theater, stamp: Stamp, star: Star, sun: Sun, swap: ArrowLeftRight, tag: Tag, tick: Check, ticket: Ticket, tiffin: UtensilsCrossed, train: TrainFront, trophy: Trophy, truck: Truck,
  umbrella: Umbrella, undo: RotateCcw, up: TrendingUp, wifi: Wifi, world: Earth, wrench: Wrench,
}
export default ICON
