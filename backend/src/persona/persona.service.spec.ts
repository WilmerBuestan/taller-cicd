import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';

type RepoSimulado = {
  create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
  save: jest.Mock<(p: Persona) => Promise<Persona>>;
  find: jest.Mock<() => Promise<Persona[]>>;
  findOneBy: jest.Mock<(w: object) => Promise<Persona | null>>;
  merge: jest.Mock<(p: Persona, d: object) => Persona>;
  remove: jest.Mock<(p: Persona) => Promise<Persona>>;
};

describe('PersonaService (unitarias con repositorio simulado)', () => {
  let service: PersonaService;
  let repo: RepoSimulado;

  const id = '550e8400-e29b-41d4-a716-446655440000';
  const dto: CreatePersonaDto = {
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1720856433',
    correo: 'ana.prueba@example.com',
    telefono: '0991234567',
  };
  const persona = { id_persona: id, estado: true, ...dto } as Persona;

  beforeEach(async () => {
    repo = {
      create: jest.fn<(dto: CreatePersonaDto) => Persona>(),
      save: jest.fn<(p: Persona) => Promise<Persona>>(),
      find: jest.fn<() => Promise<Persona[]>>(),
      findOneBy: jest.fn<(w: object) => Promise<Persona | null>>(),
      merge: jest.fn<(p: Persona, d: object) => Persona>(),
      remove: jest.fn<(p: Persona) => Promise<Persona>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda una persona', async () => {
    // ARRANGE
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // ACT
    const resultado = await service.create(dto);

    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual(persona);
  });

  it('C02: propaga el error si save falla (identificacion duplicada)', async () => {
    // ARRANGE
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(new Error('llave duplicada'));

    // ACT
    const accion = service.create(dto);

    // ASSERT
    await expect(accion).rejects.toThrow('llave duplicada');
    expect(repo.create).toHaveBeenCalledWith(dto);
  });

  it('C03: lista todas las personas', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([persona]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([persona]);
  });

  it('C04: devuelve una lista vacia si no hay personas', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([]);

    // ACT
    const resultado = await service.findAll();

    // ASSERT
    expect(resultado).toEqual([]);
  });

  it('C05: encuentra una persona por su UUID', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(persona);

    // ACT
    const resultado = await service.findOne(id);

    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
    expect(resultado).toEqual(persona);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const accion = service.findOne(id);

    // ASSERT
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
  });

  it('C07: actualiza el telefono de una persona existente', async () => {
    // ARRANGE
    const cambios = { telefono: '0989898980' };
    const actualizada = { ...persona, ...cambios } as Persona;
    repo.findOneBy.mockResolvedValue({ ...persona } as Persona);
    repo.save.mockResolvedValue(actualizada);

    // ACT
    const resultado = await service.update(id, cambios);

    // ASSERT
    expect(repo.merge).toHaveBeenCalledWith(
      expect.objectContaining({ id_persona: id }),
      cambios,
    );
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(resultado.telefono).toBe('0989898980');
  });

  it('C08: no actualiza si la persona no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const accion = service.update(id, { telefono: '0989898980' });

    // ASSERT
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.merge).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona existente', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // ACT
    const resultado = await service.remove(id);

    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(resultado).toEqual({ mensaje: `Persona con id ${id} eliminada` });
  });

  it('C10: no elimina si la persona no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT
    const accion = service.remove(id);

    // ASSERT
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
