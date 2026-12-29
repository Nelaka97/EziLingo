import type { Outfit } from './types'
export interface ShopItem { id: string; slot: keyof Outfit | 'freeze'; lv: string; en: string; price: number }
export const shop: ShopItem[] = [
  { id: 'freeze', slot: 'freeze', lv: 'Brīvdiena', en: 'Day off', price: 60 },
  { id: 'wreath', slot: 'hat', lv: 'Ziedu vainags', en: 'Flower wreath', price: 40 },
  { id: 'beanie', slot: 'hat', lv: 'Silta cepure', en: 'Warm hat', price: 60 },
  { id: 'oak', slot: 'hat', lv: 'Ozollapu vainags', en: 'Oak wreath', price: 90 },
  { id: 'grad', slot: 'hat', lv: 'Studenta cepure', en: 'Student cap', price: 150 },
  { id: 'crown', slot: 'hat', lv: 'Dzintara kronis', en: 'Amber crown', price: 400 },
  { id: 'scarf', slot: 'neck', lv: 'Rakstaina šalle', en: 'Patterned scarf', price: 50 },
  { id: 'bow', slot: 'neck', lv: 'Tauriņš', en: 'Bow tie', price: 70 },
  { id: 'beads', slot: 'neck', lv: 'Dzintara krelles', en: 'Amber beads', price: 180 },
  { id: 'glasses', slot: 'face', lv: 'Brilles', en: 'Glasses', price: 50 },
  { id: 'sun', slot: 'face', lv: 'Saulesbrilles', en: 'Sunglasses', price: 110 },
]
export const shopItem = (id: string) => shop.find((i) => i.id === id)!
