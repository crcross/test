import { GroupResponseDTO } from '../../api';
import { GroupWriteDTO } from '../../api';

export class GroupMapper {
  static toWriteDTO(group: GroupResponseDTO): GroupWriteDTO {
    return {
      name: group.name,
      code: group.code,
      description: group.description,
      permissions: group.permissions?.map((p) => p.id),
    };
  }
}
