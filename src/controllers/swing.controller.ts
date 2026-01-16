import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { SwingDetectionService } from '../services/swing-detection.service';
import { CandleRepository } from '../repositories/candle.repository';

@ApiTags('swings')
@Controller('swings')
export class SwingController {
  constructor(
    private readonly swingDetectionService: SwingDetectionService,
    private readonly candleRepository: CandleRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get swing points' })
  @ApiQuery({ name: 'limit', required: false, example: 500 })
  @ApiOkResponse({ description: 'Swing points returned.' })
  async getSwingPoints(@Query('limit') limit?: string) {
    const candles = await this.candleRepository.getLatestCandles(
      limit ? parseInt(limit, 10) : 500,
    );
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    // console.log('Swing points:', swingPoints);

    return {
      success: true,
      data: swingPoints,
      count: swingPoints.length,
    };
  }

  @Get('recent')
  @ApiOperation({ summary: 'Get recent swing points' })
  @ApiQuery({ name: 'count', required: false, example: 10 })
  @ApiOkResponse({ description: 'Recent swing points returned.' })
  async getRecentSwingPoints(@Query('count') count?: string) {
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const recent = this.swingDetectionService.getRecentSwingPoints(
      swingPoints,
      count ? parseInt(count, 10) : 10,
    );

    return {
      success: true,
      data: recent,
      count: recent.length,
    };
  }

  @Get('last-high')
  @ApiOperation({ summary: 'Get last swing high' })
  @ApiOkResponse({ description: 'Last swing high returned.' })
  async getLastSwingHigh() {
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const lastHigh = this.swingDetectionService.getLastSwingHigh(swingPoints);

    return {
      success: true,
      data: lastHigh,
    };
  }

  @Get('last-low')
  @ApiOperation({ summary: 'Get last swing low' })
  @ApiOkResponse({ description: 'Last swing low returned.' })
  async getLastSwingLow() {
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const lastLow = this.swingDetectionService.getLastSwingLow(swingPoints);

    return {
      success: true,
      data: lastLow,
    };
  }

  @Get('price-position')
  @ApiOperation({ summary: 'Get price position relative to swing points' })
  @ApiQuery({ name: 'price', required: true, example: 92064 })
  @ApiOkResponse({ description: 'Price position returned.' })
  async getPricePosition(@Query('price') price: string) {
    if (!price) {
      return {
        success: false,
        error: 'Price parameter is required',
      };
    }

    const currentPrice = parseFloat(price);
    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);

    const lastHigh = this.swingDetectionService.getLastSwingHigh(swingPoints);
    const lastLow = this.swingDetectionService.getLastSwingLow(swingPoints);
    const distanceToNearest =
      this.swingDetectionService.getDistanceToNearestSwingPoint(
        currentPrice,
        swingPoints,
      );

    return {
      success: true,
      data: {
        price: currentPrice,
        aboveLastHigh: this.swingDetectionService.isPriceAboveLastSwingHigh(
          currentPrice,
          swingPoints,
        ),
        belowLastLow: this.swingDetectionService.isPriceBelowLastSwingLow(
          currentPrice,
          swingPoints,
        ),
        lastSwingHigh: lastHigh,
        lastSwingLow: lastLow,
        distanceToNearestSwingPoint: distanceToNearest,
      },
    };
  }

  @Get('range')
  @ApiOperation({ summary: 'Get swing points in a price range' })
  @ApiQuery({ name: 'minPrice', required: true, example: 90000 })
  @ApiQuery({ name: 'maxPrice', required: true, example: 94000 })
  @ApiOkResponse({ description: 'Swing points in range returned.' })
  async getSwingPointsInRange(
    @Query('minPrice') minPrice: string,
    @Query('maxPrice') maxPrice: string,
  ) {
    if (!minPrice || !maxPrice) {
      return {
        success: false,
        error: 'Both minPrice and maxPrice parameters are required',
      };
    }

    const candles = await this.candleRepository.getLatestCandles(500);
    const swingPoints = this.swingDetectionService.detectSwingPoints(candles);
    const inRange = this.swingDetectionService.getSwingPointsInPriceRange(
      swingPoints,
      parseFloat(minPrice),
      parseFloat(maxPrice),
    );

    return {
      success: true,
      data: inRange,
      count: inRange.length,
    };
  }
}
