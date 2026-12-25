// startsy world: the icons of the game (founder, 2026-12-25: "use proper icons"). One set, Lucide, the same thin lines as in the rest
// of startsy; the few things Lucide doesn't have are drawn here on the same grid with the same line. Pixels are only in the pictures.
import {
  AlarmClock, Angry, Apple, ArrowLeft, Banknote, BedDouble, Bell, Bird, BookOpen, Bot, BriefcaseBusiness, Brush, Building2, Bus, Camera, CarTaxiFront, ChartNoAxesColumnIncreasing, Check, ChevronRight, CircleHelp,
  ClipboardCheck, Clock, CloudRain, Coffee, CookingPot, Copy, Cpu, Croissant, Crown, Cylinder, Drumstick, Eye, FileText, Flag, Flame, FlaskConical, Gamepad2, Gem, Gift, Guitar, Hand, Handshake, Heart, KeyRound,
  Landmark, Layers, Lightbulb, Lock, Mail, Map, MapPin, Megaphone, MessageCircleHeart, MicVocal, Milk, Moon, Newspaper, Orbit, Package, PackageCheck, PartyPopper, Pill, Plane, Popcorn, Presentation, Projector,
  Rocket, RollerCoaster, Route, Satellite, Search, Settings, Share2, Shield, Shirt, ShoppingBag, ShoppingBasket, Smartphone, Soup, SprayCan, Sprout, Stamp, Star, Stethoscope, Store, Sun, Tag, Tent, TestTube,
  Theater, ThermometerSun, Ticket, TrendingUp, Trophy, Truck, University, UserRound, UsersRound, UtensilsCrossed, Video, Warehouse, X, Zap, createLucideIcon,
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

const ICON = {
  // what the twelve businesses sell
  chai: Coffee, bun: Croissant, tin: Cylinder, cafe: Store, robot: Bot, plane: Plane, biryani: Soup, kebab: Drumstick, tiffin: UtensilsCrossed, pot: CookingPot, pack: PackageCheck, basket: ShoppingBasket, milk: Milk, chips: Popcorn, fruit: Apple, pill: Pill, phone: Smartphone, drone: Drone,
  rickshaw: Rickshaw, cab: CarTaxiFront, bus: Bus, road: Route, airtaxi: AirTaxi, brush: Brush, sock: Socks, sneaker: Sneaker, drop: Flame, cricket: Cricket, mushroom: Mushroom, sachet: Sun, balm: Balm, serum: FlaskConical, kit: TestTube, clinic: Stethoscope, cream: SprayCan,
  book: BookOpen, doubt: CircleHelp, test: ClipboardCheck, class: Presentation, hostel: BedDouble, campus: University, alarm: AlarmClock, shop: Store, bank: Landmark, chip: Cpu, bulb: Lightbulb, skin: Shirt, star: Star, trophy: Trophy, gamepad: Gamepad2, coaster: RollerCoaster,
  bottle: Bottle, model: Model, balloon: Balloon, satellite: Satellite, rocket: Rocket, capsule: Orbit, camera: Camera, soil: Layers, seed: Sprout, greenhouse: Warehouse, ticket: Ticket, mic: MicVocal, guitar: Guitar, stage: Theater, hologram: Projector,
  // marketing
  posters: Poster, social: MessageCircleHeart, seminars: Presentation, search: Search, creators: Video, press: Newspaper, hoardings: Hoarding,
  // pages, goals, and what can happen
  city: Building2, box: Package, horn: Megaphone, case: BriefcaseBusiness, people: UsersRound, person: UserRound, gear: Settings, map: Map, pin: MapPin, flag: Flag, stamp: Stamp, shake: Handshake, gift: Gift, bell: Bell, crown: Crown, bag: ShoppingBag, shield: Shield, eye: Eye, flame: Flame, heart: Heart,
  hand: Hand, bolt: Zap, bill: Banknote, bills: Banknote, tag: Tag, chart: ChartNoAxesColumnIncreasing, up: TrendingUp, news: Newspaper, letter: Mail, share: Share2, sun: Sun, moon: Moon, clock: Clock, angry: Angry, truck: Truck, key: KeyRound, copy: Copy, file: FileText, lamp: PartyPopper, tent: Tent,
  crow: Bird, bird: Bird, ring: Gem, rain: CloudRain, hot: ThermometerSun, tick: Check, close: X, left: ArrowLeft, right: ChevronRight, lock: Lock,
}
export default ICON
