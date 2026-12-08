import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Persona } from '../persona/entities/persona.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import { hashPassword } from './password.util';

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto): Promise<Usuario> {
    const { password, ...datos } = createUsuarioDto;
    const persona = await this.personaRepository.findOneBy({
      id_persona: datos.id_persona,
    });
    if (!persona) {
      throw new NotFoundException(
        `Persona con id ${datos.id_persona} no encontrada`,
      );
    }
    const usuario = this.usuarioRepository.create({
      ...datos,
      password_hash: await hashPassword(password),
    });
    const guardado = await this.usuarioRepository.save(usuario);
    // Se vuelve a consultar para no devolver el hash
    return await this.findOne(guardado.id_usuario);
  }

  async findAll(): Promise<Usuario[]> {
    return await this.usuarioRepository.find();
  }

  async findOne(id: string): Promise<Usuario> {
    const usuario = await this.usuarioRepository.findOneBy({ id_usuario: id });
    if (!usuario) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }
    return usuario;
  }

  async update(
    id: string,
    updateUsuarioDto: UpdateUsuarioDto,
  ): Promise<Usuario> {
    const { password, ...datos } = updateUsuarioDto;
    const usuario = await this.findOne(id);
    this.usuarioRepository.merge(usuario, datos);
    if (password) {
      usuario.password_hash = await hashPassword(password);
    }
    await this.usuarioRepository.save(usuario);
    return await this.findOne(id);
  }

  async remove(id: string): Promise<{ mensaje: string }> {
    const usuario = await this.findOne(id);
    await this.usuarioRepository.remove(usuario);
    return { mensaje: `Usuario con id ${id} eliminado` };
  }
}
