import { useContext } from 'react'
import { RestaurantContext } from '../context/restaurantContextObject'

export default function useRestaurant() {
  const ctx = useContext(RestaurantContext)
  if (!ctx) {
    throw new Error('useRestaurant debe usarse dentro de RestaurantProvider')
  }
  return ctx
}
