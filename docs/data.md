# 데이터에서 찾은 것

> 퀴즈의 답이 들어 있습니다. 먼저 풀어 보려면 [육감퀴즈](https://6gam.duckdns.org)로 가세요.

퀴즈 40개에 쓴 AI 답변에서 센 값입니다. 측정 주는 2026년 12월 20일 주이고, 출처: [GenRank.com](https://www.genrank.com/ko-kr)입니다. AI 여섯 개는 ChatGPT, Claude, Gemini, 네이버 AI 브리핑, 네이버 AI탭, 구글 AI 개요입니다.

## 네이버 AI가 네이버 항공권을 빼놓았습니다
"항공권 싸게 살 수 있는 사이트 추천해 줘"라는 질문에 다섯 개가 네이버 항공권을 말했습니다. 빼놓은 것은 **네이버 AI 브리핑** 하나입니다. 대신 스카이스캐너, 구글 항공권, 캐치프로그를 말했습니다. 답변 원문에도 '네이버'라는 말이 한 번도 나오지 않습니다. ([GenRank.com에서 원문 보기](https://www.genrank.com/ko-kr/q/travel-booking-transactional-general))

## 다섯 개는 말했는데 한 개만 빼놓은 답이 46개입니다

| 질문 | 다섯 개가 말한 답 | 혼자 빼놓은 AI | 그 AI가 대신 말한 답 |
|---|---|---|---|
| [가장 좋은 메신저 앱은?](https://www.genrank.com/ko-kr/q/messaging-apps-ko) | 카카오톡 | 네이버 AI 브리핑 | 시그널, 왓츠앱, 위챗 |
| [국내 해수욕장 추천해 줘](https://www.genrank.com/ko-kr/q/travel-beaches-best-general) | 해운대, 대천 | ChatGPT | 속초, 경포, 함덕 |
| [천만 관객 넘은 한국 영화 뭐 있어?](https://www.genrank.com/ko-kr/q/film-korean-best-general) | 기생충, 서울의 봄 | 네이버 AI 브리핑 | 실미도, 명량, 왕과 사는 남자 |
| [국내에서 많이 키우는 강아지 품종 순위 알려줘](https://www.genrank.com/ko-kr/q/dogs-best-general-3) | 믹스견 | Claude | 말티즈, 푸들, 말티푸 |

혼자 빼놓은 횟수는 네이버 AI탭 15번, ChatGPT 11번, Claude 8번, 네이버 AI 브리핑 6번, 구글 AI 개요 4번, Gemini 2번입니다. 이 46개가 '오늘의 한 문제'가 됩니다.

## AI가 말한 이름의 절반 이상은 AI 하나만 말했습니다
퀴즈 40개에 나온 이름은 모두 847개입니다. 그중 462개(55%)는 AI 하나만 말했습니다. 여섯 개가 모두 말한 이름은 66개(8%)뿐입니다. 퀴즈 10개에는 여섯 개가 모두 말한 답이 하나도 없습니다. AI 하나에게만 물으면 다른 AI가 권하는 답을 많이 놓친다는 뜻입니다.

## 센 방법
1. `GET /api/v2/questions/results`로 질문마다 AI 여섯 개의 답을 받습니다.
2. '삼성'과 '삼성전자'처럼 표기만 다른 이름은 하나로 묶습니다. 한 AI가 여러 번 말해도 한 번으로 셉니다.
3. 다섯 개가 말한 이름은 나머지 한 개의 답변 원문에서 한 번 더 찾습니다. 원문에도 없을 때만 '빼놓은 답'으로 셉니다.

세는 코드는 [app/engine/build.ts](../app/engine/build.ts)에 있습니다. 한 주의 답을 센 값이라, 다음 주에 다시 물으면 달라질 수 있습니다. 매주 새 답이 나오면 퀴즈와 함께 다시 셉니다.
