import { AddressWriteDTO, BasicAddressResponseDTO } from '../../../api';

export class AddressMapper {
  static toWriteDTO(
    address: BasicAddressResponseDTO | null,
  ): AddressWriteDTO | null {
    // console.log(address);
    if (address === null) {
      return null;
    }
    return {
      street1: address.street1,
      street2: address.street2,
      city: address.city,
      state: address.state,
      zipcode: address.zipcode,
      county: address.county,
      country: address.country,
    };
  }
}
