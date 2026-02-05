type AddressComponent = {
  longText?: string;
  shortText?: string;
  types?: string[];
};

type ParsedAddress = {
  street: string | null;
  streetNumber: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
};

function findComponent(components: AddressComponent[], type: string): AddressComponent | undefined {
  return components.find((c) => c.types?.includes(type));
}

export function parseAddressComponents(components?: AddressComponent[]): ParsedAddress {
  if (!components || components.length === 0) {
    return {
      street: null,
      streetNumber: null,
      neighborhood: null,
      city: null,
      state: null,
      postalCode: null
    };
  }

  const route = findComponent(components, 'route')?.longText ?? null;
  const streetNumber = findComponent(components, 'street_number')?.longText ?? null;
  const neighborhood =
    findComponent(components, 'sublocality')?.longText ??
    findComponent(components, 'neighborhood')?.longText ??
    null;
  const city =
    findComponent(components, 'locality')?.longText ??
    findComponent(components, 'administrative_area_level_2')?.longText ??
    null;
  const state = findComponent(components, 'administrative_area_level_1')?.shortText ?? null;
  const postalCode = findComponent(components, 'postal_code')?.longText ?? null;

  return {
    street: route,
    streetNumber,
    neighborhood,
    city,
    state,
    postalCode
  };
}
