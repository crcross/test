import { UserResponseDTO } from '../../api';
import { UserWriteDTO } from '../../api';
import { PeopleMapper } from './people/people.mapper';

export class UserMapper {
  static toWriteDTO(user: UserResponseDTO): UserWriteDTO {
    // console.log('Inside Mapper: ', user);

    return {
      email_address: user.email_address,
      dark_mode: user.dark_mode,
      groups: user.groups?.map((g) => g.id),
      permissions: user.permissions?.map((p) => p.id),
    };
  }
}
