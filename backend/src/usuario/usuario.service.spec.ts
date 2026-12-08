import { randomUUID } from 'node:crypto';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Persona } from '../persona/entities/persona.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import { verificarPassword } from './password.util';
import { UsuarioService } from './usuario.service';

describe('UsuarioService', () => {
  let service: UsuarioService;

  // Repositorios simulados: las pruebas unitarias no usan la base de datos real
  const repo = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    merge: jest.fn(),
    remove: jest.fn(),
  };
  const personaRepo = { findOneBy: jest.fn() };

  const id = randomUUID();
  const dto: CreateUsuarioDto = {
    id_persona: randomUUID(),
    username: 'aperez',
    password: randomUUID(),
  };
  const usuario = {
    id_usuario: id,
    id_persona: dto.id_persona,
    username: dto.username,
    estado: true,
  } as Usuario;

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuarioService,
        { provide: getRepositoryToken(Usuario), useValue: repo },
        { provide: getRepositoryToken(Persona), useValue: personaRepo },
      ],
    }).compile();

    service = module.get<UsuarioService>(UsuarioService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('U01: create guarda un usuario con la contrasena cifrada', async () => {
    personaRepo.findOneBy.mockResolvedValue({ id_persona: dto.id_persona });
    repo.create.mockImplementation((datos: Partial<Usuario>) => datos);
    repo.save.mockResolvedValue(usuario);
    repo.findOneBy.mockResolvedValue(usuario);

    const resultado = await service.create(dto);

    const [guardado] = repo.save.mock.calls[0] as [Usuario];
    expect(guardado).not.toHaveProperty('password');
    expect(guardado.password_hash).not.toContain(dto.password);
    expect(await verificarPassword(dto.password, guardado.password_hash)).toBe(
      true,
    );
    expect(resultado).toEqual(usuario);
  });

  it('U02: findAll lista los usuarios', async () => {
    repo.find.mockResolvedValue([usuario]);

    expect(await service.findAll()).toEqual([usuario]);
  });

  it('U03: findOne devuelve el usuario por UUID', async () => {
    repo.findOneBy.mockResolvedValue(usuario);

    const resultado = await service.findOne(id);

    expect(repo.findOneBy).toHaveBeenCalledWith({ id_usuario: id });
    expect(resultado).toEqual(usuario);
  });

  it('U04: findOne lanza NotFoundException si no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(id)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('U05: update modifica el username sin tocar la contrasena', async () => {
    const existente = { ...usuario };
    const cambios = { username: 'ana.perez' };
    repo.findOneBy.mockResolvedValue(existente);

    await service.update(id, cambios);

    const [guardado] = repo.save.mock.calls[0] as [Usuario];
    expect(repo.merge).toHaveBeenCalledWith(existente, cambios);
    expect(guardado).not.toHaveProperty('password_hash');
  });

  it('U06: remove elimina el usuario', async () => {
    repo.findOneBy.mockResolvedValue(usuario);

    const resultado = await service.remove(id);

    expect(repo.remove).toHaveBeenCalledWith(usuario);
    expect(resultado.mensaje).toContain(id);
  });

  it('U07: create lanza NotFoundException si la persona no existe', async () => {
    personaRepo.findOneBy.mockResolvedValue(null);

    await expect(service.create(dto)).rejects.toBeInstanceOf(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('U08: update cifra la nueva contrasena', async () => {
    const nueva = randomUUID();
    repo.findOneBy.mockImplementation(() => Promise.resolve({ ...usuario }));

    await service.update(id, { password: nueva });

    const [guardado] = repo.save.mock.calls[0] as [Usuario];
    expect(await verificarPassword(nueva, guardado.password_hash)).toBe(true);
    expect(await verificarPassword('otra', guardado.password_hash)).toBe(false);
  });
});
