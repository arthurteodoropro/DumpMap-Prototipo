export function coordenadas(form: FormData, campoLat = 'lat', campoLng = 'lng') {
  const latitude = String(form.get(campoLat) ?? '').trim();
  const longitude = String(form.get(campoLng) ?? '').trim();
  if (!latitude && !longitude) return { lat: null, lng: null };
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (latitude && longitude && Number.isFinite(lat) && Math.abs(lat) <= 90 &&
      Number.isFinite(lng) && Math.abs(lng) <= 180) return { lat, lng };
}
