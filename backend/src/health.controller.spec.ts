import { Test } from '@nestjs/testing';
import { HealthController } from './health.controller';

describe('HealthController',()=>{
  it('reports API health',()=>{
    const controller=new HealthController();
    expect(controller.health()).toEqual({status:'ok',service:'city-api'});
  });
});
