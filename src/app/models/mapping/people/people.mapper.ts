import { PeopleResponseDTO, PeopleWriteDTO } from '../../../api';
import { AddressMapper } from './address.mapper';

export class PeopleMapper {
  static toWriteDTO(person: PeopleResponseDTO): PeopleWriteDTO {
    // console.log(person);
    return {
      first_name: person.first_name,
      middle_name: person.middle_name,
      last_name: person.last_name,
      email_address: person.email_address,
      phone_number1: person.phone_number1,
      phone_number2: person.phone_number2,
      birth_date: person.birth_date,
      primary_address: person.primary_address
        ? AddressMapper.toWriteDTO(person.primary_address)
        : null,
      secondary_address: person.secondary_address
        ? AddressMapper.toWriteDTO(person.secondary_address)
        : null,
    };
  }
}
