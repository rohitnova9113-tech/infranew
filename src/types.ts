export interface Category {
  id: string;
  name: string;
  image: string;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  image: string;
  brand: string;
  description: string;
  unit: string;
  price: number;
  updated_at?: string;
}

export interface Settings {
  phone: string;
  whatsapp: string;
  business_name: string;
  address: string;
  whatsapp_message: string;
}
