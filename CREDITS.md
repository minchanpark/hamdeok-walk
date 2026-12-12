# 함덕해수욕장 3D 산책에 사용한 자료

서우봉 지형에 입힌 사진은 Grapesurgeon의 [Hamdeok Beach May 2026 04](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_04.jpg)입니다. 능선 부분을 잘라 서우봉의 형태에 맞춰 투영하고 셰이더로 색상을 보정했습니다. 원본과 변형한 서우봉 이미지에는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)이 적용됩니다.

하늘과 표면의 질감에는 [Poly Haven의 CC0 자료](https://polyhaven.com/license)를 사용했습니다.

- [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)
- [Coast Sand 02](https://polyhaven.com/a/coast_sand_02)
- [Damp Beach Sand 02](https://polyhaven.com/a/damp_beach_sand_02)
- [Rock Face 04](https://polyhaven.com/a/rock_face_04)
- [Rough Wood](https://polyhaven.com/a/rough_wood)

## 색상 학습

[위키미디어 공용 함덕해수욕장 사진 모음](https://commons.wikimedia.org/wiki/Category:Hamdeok_Beach)에서 14장을 골라 물, 모래, 현무암 영역 72곳을 표시했습니다. 영역마다 네 구간의 RGB 중앙값을 구해 총 288개 표본을 구성했습니다. 물가에서 먼바다까지의 위치와 재질의 밝기는 사진에서 추정한 상대값입니다. 4개 입력, 은닉층 10개 유닛, RGB 출력 3개의 소형 신경망을 학습하고 재질별 32단계의 색상표를 추출했습니다. 브라우저에서 이 색상표에 맑은 날의 색 보정, 빛, 그림자, 반사와 수면 아래의 질감을 더합니다.

해변의 거리와 소품, 서우봉의 입체 형태는 산책을 위해 재구성했습니다. 현장 실측 데이터는 사용하지 않았습니다. 바다색을 수심이나 안전 판단에 사용하지 마세요.

### 색상 표본을 추출한 사진

- [Hamdeok Beach](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach.jpg)
- [Hamdeok Beach May 2026 03](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_03.jpg)
- [Hamdeok Beach May 2026 04](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_04.jpg)
- [Hamdeok Beach May 2026 07](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_07.jpg)
- [Hamdeok Beach May 2026 08](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_08.jpg)
- [Hamdeok Beach May 2026 12](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_12.jpg)
- [Hamdeok Beach May 2026 13](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_13.jpg)
- [Hamdeok Beach May 2026 15](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_15.jpg)
- [Hamdeok Beach May 2026 16](https://commons.wikimedia.org/wiki/File:Hamdeok_Beach_May_2026_16.jpg)
- [Jeju Hamdeok Beach](https://commons.wikimedia.org/wiki/File:Jeju_Hamdeok_Beach.jpg)
- [Jeju Hamdeok Beach 2](https://commons.wikimedia.org/wiki/File:Jeju_Hamdeok_Beach_2.jpg)
- [Jejuolle-route-19(4)](https://commons.wikimedia.org/wiki/File:Jejuolle-route-19%284%29.jpg)
- [제주도 해변](https://commons.wikimedia.org/wiki/File:%EC%A0%9C%EC%A3%BC%EB%8F%84_%ED%95%B4%EB%B3%80.jpg)
- [함덕해수욕장](https://commons.wikimedia.org/wiki/File:%ED%95%A8%EB%8D%95%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A5.jpg)
